from pydantic import BaseModel


class SearchResult(BaseModel):
    symbol: str
    name: str
    market: str  # "us" or "cn"
    type: str = "stock"


class StockOverview(BaseModel):
    symbol: str
    name: str
    market: str
    current_price: float | None = None
    change: float | None = None
    change_percent: float | None = None
    open: float | None = None
    high: float | None = None
    low: float | None = None
    volume: int | None = None
    market_cap: float | None = None
    pe_ratio: float | None = None
    pb_ratio: float | None = None
    eps: float | None = None
    dividend_yield: float | None = None
    avg_volume: int | None = None
    day_high: float | None = None
    day_low: float | None = None
    previous_close: float | None = None
    currency: str = "USD"
    sector: str | None = None
    industry: str | None = None
    description: str | None = None
    website: str | None = None


class KlineData(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: int
