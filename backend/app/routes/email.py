import os
import httpx
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/email", tags=["Email"])

RESEND_API_KEY = os.getenv("RESEND_API_KEY")
SENDER_EMAIL = os.getenv("SENDER_EMAIL", "Athena Repair <onboarding@resend.dev>")


class LocationItem(BaseModel):
    title: str
    street: Optional[str] = None
    postal_code: Optional[str] = None
    city: str = "München"
    website: Optional[str] = None


class SendSummaryRequest(BaseModel):
    recipient_email: EmailStr
    category: str
    product_type: str
    repair_type: str
    district: Optional[str] = None
    estimated_cost_min: float
    estimated_cost_max: float
    co2_savings_kg: float
    recommended_locations: List[LocationItem] = []


def build_email_html(data: SendSummaryRequest) -> str:
    locations_html = ""
    for loc in data.recommended_locations:
        address = f"{loc.street}, {loc.postal_code} {loc.city}" if loc.street else f"{loc.postal_code or ''} {loc.city}"
        web_link = f'<br><a href="{loc.website}">Website besuchen</a>' if loc.website else ""
        locations_html += f"""
        <li style="margin-bottom: 12px;">
            <strong>{loc.title}</strong><br>
            {address}{web_link}
        </li>
        """

    if not locations_html:
        locations_html = "<li>Keine spezifischen Werkstätten in diesem Stadtteil gefunden.</li>"

    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
        <h2 style="color: #2e7d32;">Deine Reparatur-Übersicht – Athena Repair</h2>
        <p>Hier sind die Details zu deiner Anfrage ({data.product_type} – {data.repair_type}):</p>
        
        <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Geschätzte Kosten:</strong> {data.estimated_cost_min:.0f} € – {data.estimated_cost_max:.0f} €</p>
            <p style="margin: 4px 0;"><strong>CO₂-Ersparnis:</strong> ca. {data.co2_savings_kg:.1f} kg CO₂e</p>
            {f'<p style="margin: 4px 0;"><strong>Stadtteil:</strong> {data.district}</p>' if data.district else ''}
        </div>

        <h3>Empfohlene Werkstätten & Initiativen in München:</h3>
        <ul>
            {locations_html}
        </ul>
        <hr style="border: none; border-top: 1px solid #ddd; margin-top: 24px;">
        <p style="font-size: 12px; color: #777;">Gesendet von Athena Repair München.</p>
    </div>
    """


@router.post("/send-summary")
async def send_repair_summary(payload: SendSummaryRequest):
    if not RESEND_API_KEY:
        raise HTTPException(status_code=500, detail="E-Mail-Service ist nicht konfiguriert (RESEND_API_KEY fehlt).")

    html_content = build_email_html(payload)

    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(
            "https://api.resend.com/emails",
            headers={
                "Authorization": f"Bearer {RESEND_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "from": SENDER_EMAIL,
                "to": [payload.recipient_email],
                "subject": f"Deine Reparatur-Infos: {payload.product_type} ({payload.repair_type})",
                "html": html_content,
            },
        )

    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail=f"E-Mail-Versand fehlgeschlagen: {response.text}")

    return {"status": "sent", "recipient": payload.recipient_email}