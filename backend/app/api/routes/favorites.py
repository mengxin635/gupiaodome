"""
自选股管理 — Supabase 存储
"""
from fastapi import APIRouter

from app.db.supabase_client import get_supabase
from app.schemas.favorite import FavoriteCreate, FavoriteResponse

router = APIRouter(prefix="/api/favorites", tags=["favorites"])

TABLE = "favorites"


@router.get("", response_model=list[FavoriteResponse])
async def list_favorites():
    supabase = get_supabase()
    result = supabase.table(TABLE).select("*").order("added_at", desc=True).execute()
    return [FavoriteResponse(**row) for row in result.data]


@router.post("", response_model=FavoriteResponse)
async def add_favorite(body: FavoriteCreate):
    supabase = get_supabase()

    # 检查重复
    existing = supabase.table(TABLE).select("*").eq("stock_symbol", body.stock_symbol).execute()
    if existing.data:
        return FavoriteResponse(**existing.data[0])

    result = supabase.table(TABLE).insert({
        "stock_symbol": body.stock_symbol,
        "stock_name": body.stock_name,
        "market": body.market,
        "notes": body.notes,
        "price_alert_high": body.price_alert_high,
        "price_alert_low": body.price_alert_low,
    }).execute()
    return FavoriteResponse(**result.data[0])


@router.delete("/{favorite_id}")
async def remove_favorite(favorite_id: int):
    supabase = get_supabase()
    supabase.table(TABLE).delete().eq("id", favorite_id).execute()
    return {"status": "deleted", "id": favorite_id}
