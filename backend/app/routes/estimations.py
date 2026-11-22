from typing import List, Optional
from fastapi import APIRouter, Depends, Query, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.database import get_db
from app.models import ProductImpactBenchmark, RepairCostBenchmark, RepairLocation
from app.districts import get_postal_codes_for_district

router = APIRouter(prefix="/estimations", tags=["Estimations"])


# 1. Pydantic-Schema für die Reparaturorte
class LocationOut(BaseModel):
    id: int
    title: str
    source: str
    street: Optional[str] = None
    postal_code: Optional[str] = None
    city: str
    categories: Optional[str] = None
    website: Optional[str] = None

    class Config:
        from_attributes = True


# 2. Was das Frontend an die API schickt
class EstimationRequest(BaseModel):
    category: str  # z. B. "textiles" oder "electronics"
    product_type: str  # z. B. "jeans" oder "smartphone"
    repair_type: Optional[str] = None  # z. B. "zipper" oder "battery"
    postal_code: Optional[str] = None  # z. B. "80339"


# 3. Was die API als Antwort zurückgibt
class EstimationResponse(BaseModel):
    category: str
    product_type: str
    repair_type: Optional[str]
    co2_saved_kg: float
    waste_avoided_kg: float
    cost_min_eur: Optional[float]
    cost_max_eur: Optional[float]
    recommended_locations: List[LocationOut] = []

from fastapi import BackgroundTasks

# @router.post("/admin/sync-locations", tags=["Admin"])
# async def trigger_scraper(background_tasks: BackgroundTasks):
#     from app.scraper.run_all import main as run_scraper_job
#     background_tasks.add_task(run_scraper_job)
#     return {"message": "Scraper im Hintergrund auf Render gestartet"}

# @router.post("/", response_model=EstimationResponse)
# async def calculate_estimation(
#     payload: EstimationRequest,
#     db: AsyncSession = Depends(get_db)
# ):
@router.get("/", response_model=EstimationResponse)
async def calculate_estimation(
    category: str = Query(..., description="e.g. textiles or electronics"),
    product_type: str = Query(..., description="e.g. jeans or smartphone"),
    repair_type: str = Query(..., description="e.g. zipper or battery"),
    district: Optional[str] = Query(None),
    postal_code: Optional[str] = Query(None, description="e.g. 80339"),
    db: AsyncSession = Depends(get_db)
):
    # # 1. Ökologische Benchmarks (CO2 & Gewicht) aus der DB holen
    # impact_stmt = select(ProductImpactBenchmark).where(
    #     ProductImpactBenchmark.product_type.ilike(payload.product_type)
    # )
    # impact_result = await db.execute(impact_stmt)
    # impact = impact_result.scalars().first()

    # if not impact:
    #     raise HTTPException(
    #         status_code=404,
    #         detail=f"Keine ökologischen Daten für Produkttyp '{payload.product_type}' gefunden."
    #     )

    # # 2. Reparaturkosten-Korridor ermitteln (falls repair_type übergeben wurde)
    # cost_min = None
    # cost_max = None
    # if payload.repair_type:
    #     cost_stmt = select(RepairCostBenchmark).where(
    #         RepairCostBenchmark.product_type.ilike(payload.product_type),
    #         RepairCostBenchmark.repair_type.ilike(payload.repair_type)
    #     )
    #     cost_result = await db.execute(cost_stmt)
    #     cost_benchmark = cost_result.scalars().first()

    #     if cost_benchmark:
    #         cost_min = cost_benchmark.cost_min
    #         cost_max = cost_benchmark.cost_max

    # # 3. Bis zu 5 passende Reparatur-Orte aus der Datenbank ermitteln
    # cat_keyword = "textil" if "textil" in payload.category.lower() else "elektronik" if "elektron" in payload.category.lower() else ""

    # locations: List[RepairLocation] = []

    # # A) Exakter Treffer: Gleiche PLZ + passende Kategorie
    # if payload.postal_code:
    #     stmt_plz = (
    #         select(RepairLocation)
    #         .where(
    #             RepairLocation.postal_code == payload.postal_code,
    #             RepairLocation.categories.ilike(f"%{cat_keyword}%")
    #         )
    #         .limit(5)
    #     )
    #     res_plz = await db.execute(stmt_plz)
    #     locations.extend(res_plz.scalars().all())

    # # B) Fallback / Auffüllen auf 5 Orte: Andere Münchner Orte passender Kategorie
    # if len(locations) < 5:
    #     existing_ids = [loc.id for loc in locations]
    #     needed = 5 - len(locations)

    #     stmt_fallback = select(RepairLocation).where(
    #         RepairLocation.id.not_in(existing_ids) if existing_ids else True,
    #         RepairLocation.categories.ilike(f"%{cat_keyword}%") if cat_keyword else True
    #     ).limit(needed)

    #     res_fallback = await db.execute(stmt_fallback)
    #     locations.extend(res_fallback.scalars().all())

    # # C) Wenn immer noch keine 5 voll sind: Beliebige Orte (z. B. allgemeine Repair Cafés)
    # if len(locations) < 5:
    #     existing_ids = [loc.id for loc in locations]
    #     needed = 5 - len(locations)

    #     stmt_any = select(RepairLocation).where(
    #         RepairLocation.id.not_in(existing_ids) if existing_ids else True
    #     ).limit(needed)

    #     res_any = await db.execute(stmt_any)
    #     locations.extend(res_any.scalars().all())

    # return EstimationResponse(
    #     category=payload.category,
    #     product_type=payload.product_type,
    #     repair_type=payload.repair_type,
    #     co2_saved_kg=impact.co2e_kg,
    #     waste_avoided_kg=impact.avg_weight_kg,
    #     cost_min_eur=cost_min,
    #     cost_max_eur=cost_max,
    #     recommended_locations=locations
    # )
    # 1. Benchmarks abfragen (direkt mit category, product_type, repair_type - OHNE payload.)
    impact_stmt = select(ProductImpactBenchmark).where(
        ProductImpactBenchmark.product_type == product_type
    )
    impact_res = await db.execute(impact_stmt)
    impact = impact_res.scalars().first()

    cost_stmt = select(RepairCostBenchmark).where(
        RepairCostBenchmark.product_type == product_type,
        RepairCostBenchmark.repair_type == repair_type
    )
    cost_res = await db.execute(cost_stmt)
    cost = cost_res.scalars().first()

    # Fallback-Werte, falls für die Kombination noch kein Benchmark in der DB ist
    co2_saved = impact.co2e_kg if impact else 0.0
    waste_avoided = impact.avg_weight_kg if impact else 0.0
    cost_min = cost.cost_min if cost else 0.0
    cost_max = cost.cost_max if cost else 0.0

    # 2. Locations abfragen
    loc_stmt = select(RepairLocation)

    if district:
        plz_list = get_postal_codes_for_district(district)
        if plz_list:
            loc_stmt = loc_stmt.where(RepairLocation.postal_code.in_(plz_list))
    elif isinstance(postal_code, str) and postal_code:
        loc_stmt = loc_stmt.where(RepairLocation.postal_code.like(f"{postal_code[:2]}%"))
    # elif postal_code:
    #     loc_stmt = loc_stmt.where(RepairLocation.postal_code.like(f"{postal_code[:2]}%"))

    loc_stmt = loc_stmt.limit(5)
    loc_result = await db.execute(loc_stmt)
    locations = loc_result.scalars().all()

    # loc_stmt = select(RepairLocation)
    # if postal_code:
    #     # Priorisiere PLZ-Treffer
    #     loc_stmt = loc_stmt.where(RepairLocation.postal_code.startswith(postal_code[:2]))
    
    # loc_res = await db.execute(loc_stmt.limit(5))
    # locations = loc_res.scalars().all()

    # 3. Response zurückgeben
    return EstimationResponse(
        category=category,
        product_type=product_type,
        repair_type=repair_type,
        co2_saved_kg=co2_saved,
        waste_avoided_kg=waste_avoided,
        cost_min_eur=cost_min,
        cost_max_eur=cost_max,
        recommended_locations=locations
    )