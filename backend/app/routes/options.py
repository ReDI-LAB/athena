from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import CatalogTerm, MunichDistrict, RepairCostBenchmark

router = APIRouter(prefix="/options", tags=["Options"])


def format_term(term: CatalogTerm, lang: str) -> dict:
    return {
        "key": term.key,
        "label": term.label_de if lang == "de" else term.label_en,
        "parent_key": term.parent_key,
    }


@router.get("/categories")
async def get_categories(
    lang: str = Query("en", pattern="^(en|de)$"),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(CatalogTerm).where(CatalogTerm.term_type == "category").order_by(CatalogTerm.id)
    terms = (await db.execute(stmt)).scalars().all()
    return [format_term(t, lang) for t in terms]


@router.get("/products")
async def get_products(
    category: Optional[str] = Query(None),
    lang: str = Query("en", pattern="^(en|de)$"),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(CatalogTerm).where(CatalogTerm.term_type == "product_type")
    if category:
        stmt = stmt.where(CatalogTerm.parent_key == category.lower())
    terms = (await db.execute(stmt.order_by(CatalogTerm.id))).scalars().all()
    return [format_term(t, lang) for t in terms]


@router.get("/repairs")
async def get_repairs(
    category: Optional[str] = Query(None),
    product_type: Optional[str] = Query(None),
    lang: str = Query("en", pattern="^(en|de)$"),
    db: AsyncSession = Depends(get_db),
):
    # Ermittle gültige repair_types für dieses Produkt aus RepairCostBenchmark
    bench_stmt = select(RepairCostBenchmark.repair_type).distinct()
    if category:
        bench_stmt = bench_stmt.where(RepairCostBenchmark.category == category.lower())
    if product_type:
        bench_stmt = bench_stmt.where(RepairCostBenchmark.product_type == product_type.lower())

    valid_keys = (await db.execute(bench_stmt)).scalars().all()

    term_stmt = select(CatalogTerm).where(CatalogTerm.term_type == "repair_type")
    if valid_keys:
        term_stmt = term_stmt.where(CatalogTerm.key.in_(valid_keys))

    terms = (await db.execute(term_stmt.order_by(CatalogTerm.id))).scalars().all()
    return [format_term(t, lang) for t in terms]


@router.get("/districts")
async def get_districts(db: AsyncSession = Depends(get_db)):
    stmt = select(MunichDistrict).order_by(MunichDistrict.name)
    districts = (await db.execute(stmt)).scalars().all()
    return [
        {
            "name": d.name,
            "postal_codes": [p.strip() for p in d.postal_codes.split(",") if p.strip()],
        }
        for d in districts
    ]