import re
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from rapidfuzz import fuzz
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import CatalogTerm, MunichDistrict, RepairCostBenchmark
from app.routes.estimations import calculate_estimation

router = APIRouter(prefix="/search", tags=["Search"])

_TERMS_CACHE = None
_DISTRICTS_CACHE = None


class ParsedQueryResponse(BaseModel):
    raw_query: str
    detected_category: Optional[str] = None
    detected_product_type: Optional[str] = None
    detected_repair_type: Optional[str] = None
    detected_district: Optional[str] = None
    detected_postal_code: Optional[str] = None
    confidence: str


def _match_best_term(text: str, words: list[str], terms: list[CatalogTerm], threshold: int = 80) -> Optional[CatalogTerm]:
    best_term = None
    best_score = 0

    for term in terms:
        kw_list = [k.strip().lower() for k in term.keywords.split(",") if k.strip()]
        for kw in kw_list:
            if kw in text:
                score = 100
            else:
                score = max((fuzz.ratio(kw, w) for w in words if len(w) >= 3), default=0)

            if score >= threshold and score > best_score:
                best_score = score
                best_term = term

    return best_term


async def parse_query_from_db(q: str, db: AsyncSession) -> ParsedQueryResponse:
    global _TERMS_CACHE, _DISTRICTS_CACHE
    if _TERMS_CACHE is None:
        _TERMS_CACHE = (await db.execute(select(CatalogTerm))).scalars().all()
    if _DISTRICTS_CACHE is None:
        _DISTRICTS_CACHE = (await db.execute(select(MunichDistrict))).scalars().all()

    text = q.strip().lower()
    words = re.findall(r"[a-zäöüß0-9-]+", text)

    categories = [t for t in _TERMS_CACHE if t.term_type == "category"]
    products = [t for t in _TERMS_CACHE if t.term_type == "product_type"]
    repairs = [t for t in _TERMS_CACHE if t.term_type == "repair_type"]

    matched_product = _match_best_term(text, words, products, threshold=78)
    matched_category = _match_best_term(text, words, categories, threshold=82)

    # Wenn ein Produkt erkannt wurde, schränke die Reparaturtypen auf die gültigen für dieses Produkt ein
    candidate_repairs = repairs
    if matched_product:
        valid_rep_keys = (
            await db.execute(
                select(RepairCostBenchmark.repair_type)
                .where(RepairCostBenchmark.product_type == matched_product.key)
                .distinct()
            )
        ).scalars().all()
        if valid_rep_keys:
            candidate_repairs = [r for r in repairs if r.key in valid_rep_keys]

    matched_repair = _match_best_term(text, words, candidate_repairs, threshold=78)

    final_category = (
        matched_product.parent_key
        if matched_product and matched_product.parent_key
        else (matched_category.key if matched_category else None)
    )

    # 5-stellige Münchner PLZ erkennen (z.B. 80333)
    plz_match = re.search(r"\b(8[01]\d{3})\b", text)
    detected_plz = plz_match.group(1) if plz_match else None

    # Münchner Stadtteil aus Cache erkennen
    detected_district = None
    best_dist_score = 0
    for d in _DISTRICTS_CACHE:
        d_lower = d.name.lower()
        if d_lower in text:
            detected_district = d.name
            break
        for part in re.split(r"[- ]", d_lower):
            if len(part) >= 5:
                score = max((fuzz.ratio(part, w) for w in words if len(w) >= 5), default=0)
                if score >= 82 and score > best_dist_score:
                    best_dist_score = score
                    detected_district = d.name

    confidence = "high" if (matched_product and matched_repair) else ("medium" if (matched_product or matched_repair) else "low")

    return ParsedQueryResponse(
        raw_query=q,
        detected_category=final_category,
        detected_product_type=matched_product.key if matched_product else None,
        detected_repair_type=matched_repair.key if matched_repair else None,
        detected_district=detected_district,
        detected_postal_code=detected_plz,
        confidence=confidence,
    )


@router.get("/parse", response_model=ParsedQueryResponse)
async def parse_search_query(
    q: str = Query(..., min_length=2),
    db: AsyncSession = Depends(get_db),
):
    return await parse_query_from_db(q, db)


@router.get("/estimate")
async def search_and_estimate(
    q: str = Query(..., min_length=2),
    district: Optional[str] = Query(None),
    postal_code: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    parsed = await parse_query_from_db(q, db)

    if not parsed.detected_product_type or not parsed.detected_repair_type:
        raise HTTPException(
            status_code=422,
            detail="We couldn’t identify your repair request. Please specify the item and what is broken (e.g. 'coffee machine pump' or 'smartphone screen').",
        )

    return await calculate_estimation(
        category=parsed.detected_category or "electronics",
        product_type=parsed.detected_product_type,
        repair_type=parsed.detected_repair_type,
        district=district or parsed.detected_district,
        postal_code=postal_code or parsed.detected_postal_code,
        db=db,
    )