from datetime import datetime

from sqlalchemy import String, Float, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Favorite(Base):
    __tablename__ = "favorites"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    stock_symbol: Mapped[str] = mapped_column(String(20), index=True)
    stock_name: Mapped[str] = mapped_column(String(200))
    market: Mapped[str] = mapped_column(String(10), default="us")
    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)
    price_alert_high: Mapped[float | None] = mapped_column(nullable=True)
    price_alert_low: Mapped[float | None] = mapped_column(nullable=True)
    added_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
