from pydantic import BaseModel

from app.schemas.stock import StockOverview, KlineData


class CompareRequest(BaseModel):
    symbols: list[str]
    market: str = "us"


class CompareResult(BaseModel):
    overviews: list[StockOverview]
    histories: dict[str, list[KlineData]]
