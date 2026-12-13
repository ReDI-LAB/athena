from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import (
    MunichDistrict,
    ProductImpactBenchmark,
    RepairCostBenchmark,
    RepairLocation,
)

router = APIRouter(prefix="/estimations", tags=["Estimations"])


@router.get("/")
async def calculate_estimation(
    category: str = Query(..., description="z.B. electronics, textiles"),
    product_type: str = Query(..., description="z.B. smartphone, coffee_machine, jeans"),
    repair_type: str = Query(..., description="z.B. display, pump, zipper"),
    district: Optional[str] = Query(None, description="Münchner Stadtteil, z.B. Altstadt-Lehel"),
    postal_code: Optional[str] = Query(None, description="Exakte PLZ, z.B. 80333"),
    db: AsyncSession = Depends(get_db),
):
    cat_clean = category.strip().lower()
    prod_raw = product_type.strip().lower()
    prod_variants = list({prod_raw, prod_raw.replace(" ", "_"), prod_raw.replace("_", " ")})
    rep_raw = repair_type.strip().lower()
    rep_variants = list({rep_raw, rep_raw.replace(" ", "_"), rep_raw.replace("_", " ")})

    # 1. Kosten-Benchmark laden
    cost_stmt = select(RepairCostBenchmark).where(
        RepairCostBenchmark.category == cat_clean,
        RepairCostBenchmark.product_type.in_(prod_variants),
        RepairCostBenchmark.repair_type.in_(rep_variants),
    )
    cost_row = (await db.execute(cost_stmt)).scalars().first()
    if not cost_row:
        raise HTTPException(
            status_code=404,
            detail=f"Keine Kostenschätzung gefunden für {cat_clean} / {prod_raw} / {rep_raw}.",
        )

    # 2. CO2-Impact laden
    impact_stmt = select(ProductImpactBenchmark).where(
        ProductImpactBenchmark.category == cat_clean,
        ProductImpactBenchmark.product_type.in_(prod_variants),
    )
    impact_row = (await db.execute(impact_stmt)).scalars().first()
    co2_savings = round(impact_row.co2e_kg * 0.8, 1) if impact_row else 25.0

    # 3. PLZ-Liste bestimmen (über postal_code oder district aus DB)
    target_plzs: List[str] = []
    if isinstance(postal_code, str) and postal_code.strip():
        target_plzs = [postal_code.strip()]
    elif isinstance(district, str) and district.strip():
        dist_stmt = select(MunichDistrict).where(
            MunichDistrict.name.ilike(f"%{district.strip()}%")
        )
        dist_row = (await db.execute(dist_stmt)).scalar_one_or_none()
        if dist_row:
            target_plzs = [p.strip() for p in dist_row.postal_codes.split(",") if p.strip()]

    # 4. Passende Fachwerkstätten filtern (primär über categories-Spalte, nicht über Nachnamen im Titel)
        CATEGORY_KEYWORDS = {
            "textiles": [
                "textil", "kleidung", "schuh", "schuster", "schneiderei",
                "leder", "tasche", "näherei", "clothing", "shoe", "tailor"
            ],
            "electronics": [
                "elektr", "computer", "handy", "smartphone", "laptop",
                "pc", "tv", "audio", "haushalt", "kaffee", "radio", "technik", "edv"
            ],
        }

        keywords = list(CATEGORY_KEYWORDS.get(cat_clean, [cat_clean]))
        if prod_raw in ("shoes", "shoe"):
            keywords = ["schuh", "schuster", "absatz", "sohle", "shoe"] + keywords

        def build_loc_query(use_plz: bool, strict_category: bool):
            q = select(RepairLocation)
            if use_plz and target_plzs:
                q = q.where(RepairLocation.postal_code.in_(target_plzs))
            if strict_category:
                # Primär auf die offizielle categories-Spalte matchen (verhindert "Schuhbauer" / "Änderungscomputerei")
                conditions = [RepairLocation.categories.ilike(f"%{kw}%") for kw in keywords]
                q = q.where(or_(*conditions))
            return q.limit(30)

        def deduplicate_locations(rows: list[RepairLocation]) -> list[RepairLocation]:
            seen = set()
            unique = []
            for loc in rows:
                key = ((loc.title or "").strip().lower(), (loc.postal_code or "").strip())
                if key not in seen:
                    seen.add(key)
                    unique.append(loc)
            return unique[:10]

        # Versuch 1: Fachwerkstatt im gewählten Stadtteil / PLZ
        raw_locations = (await db.execute(build_loc_query(use_plz=True, strict_category=True))).scalars().all()
        locations = deduplicate_locations(raw_locations)
        is_fallback = False

        # Versuch 2: Fachwerkstatt in ganz München (falls im Stadtteil nichts gefunden)
        if not locations and target_plzs:
            raw_locations = (await db.execute(build_loc_query(use_plz=False, strict_category=True))).scalars().all()
            locations = deduplicate_locations(raw_locations)
            is_fallback = True

        # Versuch 3: Falls kein spezifischer Fachbetrieb existiert, allgemeine Reparaturbetriebe
        if not locations:
            raw_locations = (await db.execute(build_loc_query(use_plz=bool(target_plzs), strict_category=False))).scalars().all()
            locations = deduplicate_locations(raw_locations)
            if not locations and target_plzs:
                raw_locations = (await db.execute(build_loc_query(use_plz=False, strict_category=False))).scalars().all()
                locations = deduplicate_locations(raw_locations)
                is_fallback = True

    # 5. Ergebnis zurückgeben
    return {
        "category": cat_clean,
        "product_type": cost_row.product_type,
        "repair_type": cost_row.repair_type,
        "district": district if isinstance(district, str) else None,
        "postal_code": postal_code if isinstance(postal_code, str) else None,
        "estimated_cost_min": cost_row.cost_min,
        "estimated_cost_max": cost_row.cost_max,
        "currency": "EUR",
        "co2_savings_kg": co2_savings,
        "fallback_used": is_fallback,
        "recommended_locations": [
            {
                "id": loc.id,
                "title": loc.title,
                "street": getattr(loc, "street", None),
                "postal_code": loc.postal_code,
                "city": getattr(loc, "city", "München"),
                "website": getattr(loc, "website", None),
                "categories": getattr(loc, "categories", None),
            }
            for loc in locations
        ],
    }