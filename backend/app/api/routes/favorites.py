from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.favorite import Favorite
from app.schemas.favorite import FavoriteCreate, FavoriteResponse

router = APIRouter(prefix="/api/favorites", tags=["favorites"])


@router.get("", response_model=list[FavoriteResponse])
async def list_favorites(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Favorite).order_by(Favorite.added_at.desc()))
    favorites = result.scalars().all()
    return [FavoriteResponse.model_validate(f) for f in favorites]


@router.post("", response_model=FavoriteResponse)
async def add_favorite(body: FavoriteCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(
        select(Favorite).where(Favorite.stock_symbol == body.stock_symbol)
    )
    if existing.scalar_one_or_none():
        # Already exists, return it
        fav = existing.scalar_one()
        return FavoriteResponse.model_validate(fav)

    fav = Favorite(
        stock_symbol=body.stock_symbol,
        stock_name=body.stock_name,
        market=body.market,
        notes=body.notes,
        price_alert_high=body.price_alert_high,
        price_alert_low=body.price_alert_low,
    )
    db.add(fav)
    await db.flush()
    await db.refresh(fav)
    return FavoriteResponse.model_validate(fav)


@router.delete("/{favorite_id}")
async def remove_favorite(favorite_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Favorite).where(Favorite.id == favorite_id))
    fav = result.scalar_one_or_none()
    if fav:
        await db.delete(fav)
        await db.flush()
    return {"status": "deleted", "id": favorite_id}
