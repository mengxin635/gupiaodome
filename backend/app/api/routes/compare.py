from fastapi import APIRouter

from app.schemas.compare import CompareRequest, CompareResult
from app.services.stock_service import stock_service

router = APIRouter(prefix="/api/compare", tags=["compare"])


@router.post("", response_model=CompareResult)
async def compare_stocks(body: CompareRequest):
    overviews = []
    histories = {}
    for symbol in body.symbols:
        overview = await stock_service.get_overview(symbol, body.market)
        overviews.append(overview)
        histories[symbol] = await stock_service.get_history(symbol, body.market, period="6mo")
    return CompareResult(overviews=overviews, histories=histories)
