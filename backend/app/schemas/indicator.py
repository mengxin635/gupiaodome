from pydantic import BaseModel


class IndicatorBundle(BaseModel):
    symbol: str
    ma: dict[str, list[float | None]] | None = None
    macd: dict[str, list[float | None]] | None = None
    rsi: list[float | None] | None = None
    boll: dict[str, list[float | None]] | None = None
    kdj: dict[str, list[float | None]] | None = None
