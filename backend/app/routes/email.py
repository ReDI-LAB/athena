import hmac
import html
import os
import time
from collections import defaultdict
from typing import List, Optional
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import ProductImpactBenchmark, RepairCostBenchmark, RepairLocation

router = APIRouter(prefix="/email", tags=["Email"])

_RATE_LIMIT_STORE: dict[str, list[float]] = defaultdict(list)
MAX_EMAILS_PER_HOUR = 5


def _check_rate_limit(client_key: str):
    now = time.time()
    window_start = now - 3600
    recent = [ts for ts in _RATE_LIMIT_STORE[client_key] if ts > window_start]
    if len(recent) >= MAX_EMAILS_PER_HOUR:
        raise HTTPException(
            status_code=429,
            detail="Too many email requests. Please try again later.",
        )
    recent.append(now)
    _RATE_LIMIT_STORE[client_key] = recent


def _safe_http_url(raw_url: Optional[str]) -> Optional[str]:
    if not raw_url:
        return None
    parsed = urlparse(raw_url.strip())
    if parsed.scheme in ("http", "https") and parsed.netloc:
        return html.escape(raw_url.strip(), quote=True)
    return None


class SendSummaryRequest(BaseModel):
    recipient_email: EmailStr
    category: str = Field(..., min_length=2, max_length=50)
    product_type: str = Field(..., min_length=2, max_length=50)
    repair_type: str = Field(..., min_length=2, max_length=50)
    district: Optional[str] = Field(None, max_length=100)
    location_ids: List[int] = Field(default_factory=list, max_length=10)


@router.post("/send-summary")
async def send_repair_summary(
    payload: SendSummaryRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # 1. Shared-Secret-Prüfung (wenn PROXY_SHARED_SECRET gesetzt ist)
    expected_secret = os.getenv("PROXY_SHARED_SECRET")
    provided_secret = request.headers.get("X-Proxy-Secret", "")
    is_trusted_proxy = bool(expected_secret) and hmac.compare_digest(provided_secret, expected_secret)

    if expected_secret and not is_trusted_proxy:
        raise HTTPException(status_code=403, detail="Unauthorized proxy request.")

    # 2. Besucher-IP nur aus Header übernehmen, wenn der Request vom authentifizierten Proxy kommt
    forwarded_ip = request.headers.get("X-Forwarded-Visitor-IP", "").strip()
    if is_trusted_proxy and forwarded_ip:
        client_ip = forwarded_ip.split(",")[0].strip()
    else:
        client_ip = request.client.host if request.client else "unknown"

    _check_rate_limit(client_ip)

    cat_clean = payload.category.strip().lower()
    prod_clean = payload.product_type.strip().lower()
    rep_clean = payload.repair_type.strip().lower()

    # 3. Vertrauenswürdige Kosten- & CO2-Daten aus DB laden
    cost_row = (
        await db.execute(
            select(RepairCostBenchmark).where(
                RepairCostBenchmark.category == cat_clean,
                RepairCostBenchmark.product_type == prod_clean,
                RepairCostBenchmark.repair_type == rep_clean,
            )
        )
    ).scalars().first()

    if not cost_row:
        raise HTTPException(status_code=404, detail="Repair benchmark not found.")

    impact_row = (
        await db.execute(
            select(ProductImpactBenchmark).where(
                ProductImpactBenchmark.category == cat_clean,
                ProductImpactBenchmark.product_type == prod_clean,
            )
        )
    ).scalars().first()
    co2_savings = round(impact_row.co2e_kg * 0.8, 1) if impact_row else 25.0

    # 4. Werkstätten laden & prüfen, ob alle angefragten IDs existieren (sonst 404)
    locations = []
    unique_ids = list(dict.fromkeys(payload.location_ids[:10]))
    if unique_ids:
        locations = (
            await db.execute(
                select(RepairLocation).where(RepairLocation.id.in_(unique_ids))
            )
        ).scalars().all()
        if len(locations) != len(unique_ids):
            raise HTTPException(
                status_code=404,
                detail="One or more requested repair location IDs were not found.",
            )

    # 5. HTML sicher zusammenbauen 
    safe_product = html.escape(prod_clean.replace("_", " ").title())
    safe_repair = html.escape(rep_clean.replace("_", " ").title())
    safe_district = html.escape(payload.district.strip()) if payload.district else "München"

    shops_html = ""
    for loc in locations:
        safe_title = html.escape(loc.title or "")
        safe_street = html.escape(loc.street) if getattr(loc, "street", None) else ""
        safe_plz = html.escape(loc.postal_code or "")
        safe_city = html.escape(getattr(loc, "city", None) or "München")
        safe_url = _safe_http_url(getattr(loc, "website", None))

        address_line = f"{safe_street}, {safe_plz} {safe_city}".strip(", ")
        link_html = f' – <a href="{safe_url}">Website</a>' if safe_url else ""
        shops_html += f"<li><strong>{safe_title}</strong> ({address_line}){link_html}</li>"

    if not shops_html:
        shops_html = "<li>No specific repair locations selected.</li>"

    html_body = f"""
    <h2>Athena Repair Summary</h2>
    <p><strong>Item:</strong> {safe_product} ({safe_repair})</p>
    <p><strong>Area:</strong> {safe_district}</p>
    <p><strong>Estimated Repair Cost:</strong> {cost_row.cost_min} – {cost_row.cost_max} EUR</p>
    <p><strong>Estimated CO₂ Savings:</strong> {co2_savings} kg</p>
    <h3>Recommended Repair Locations</h3>
    <ul>{shops_html}</ul>
    """

    resend_api_key = os.getenv("RESEND_API_KEY")
    if not resend_api_key:
        raise HTTPException(status_code=500, detail="Email service not configured.")

    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {resend_api_key}"},
            json={
                "from": "Athena Repair <onboarding@resend.dev>",
                "to": [str(payload.recipient_email)],
                "subject": f"Athena Repair Summary: {safe_product}",
                "html": html_body,
            },
        )

    if resp.status_code >= 400:
        raise HTTPException(status_code=502, detail="Email provider rejected the request.")

    return {"status": "sent", "recipient": str(payload.recipient_email)}