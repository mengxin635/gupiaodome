from fastapi import APIRouter, Query

from app.schemas.stock import StockOverview, KlineData, SearchResult
from app.schemas.indicator import IndicatorBundle
from app.services.stock_service import stock_service
from app.services.indicator_service import calculate_all_indicators

router = APIRouter(prefix="/api/stocks", tags=["stocks"])


@router.get("/search", response_model=list[SearchResult])
async def search_stocks(q: str = Query(..., min_length=1), market: str | None = None):
    return await stock_service.search(q, market)


@router.get("/{symbol}", response_model=StockOverview)
async def get_stock_overview(symbol: str, market: str | None = None):
    return await stock_service.get_overview(symbol, market)


@router.get("/{symbol}/history", response_model=list[KlineData])
async def get_stock_history(
    symbol: str,
    market: str | None = None,
    period: str = "6mo",
    interval: str = "1d",
):
    return await stock_service.get_history(symbol, market, period=period, interval=interval)


@router.get("/{symbol}/indicators", response_model=IndicatorBundle)
async def get_stock_indicators(
    symbol: str,
    market: str | None = None,
    period: str = "6mo",
    types: str = "ma,macd,rsi,boll,kdj",
):
    kline_data = await stock_service.get_history(symbol, market, period=period)
    all_indicators = calculate_all_indicators(kline_data)

    requested_types = set(t.strip() for t in types.split(","))
    result = {"symbol": symbol}
    for t in requested_types:
        if t in all_indicators:
            result[t] = all_indicators[t]
    return result
