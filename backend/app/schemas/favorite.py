from datetime import datetime

from pydantic import BaseModel


class FavoriteCreate(BaseModel):
    stock_symbol: str
    stock_name: str
    market: str = "us"
    notes: str | None = None
    price_alert_high: float | None = None
    price_alert_low: float | None = None


class FavoriteResponse(BaseModel):
    id: int
    stock_symbol: str
    stock_name: str
    market: str
    notes: str | None = None
    price_alert_high: float | None = None
    price_alert_low: float | None = None
    added_at: datetime

    model_config = {"from_attributes": True}
