import json
import time
from abc import ABC, abstractmethod
from functools import lru_cache

import yfinance as yf
import pandas as pd

from app.schemas.stock import StockOverview, KlineData, SearchResult


class TTLCache:
    """Simple in-memory TTL cache."""
    def __init__(self, ttl: int = 300):
        self.ttl = ttl
        self._store: dict[str, tuple[float, any]] = {}

    def get(self, key: str) -> any:
        if key in self._store:
            ts, val = self._store[key]
            if time.time() - ts < self.ttl:
                return val
            del self._store[key]
        return None

    def set(self, key: str, value: any) -> None:
        self._store[key] = (time.time(), value)

    def clear(self) -> None:
        self._store.clear()

_cache = TTLCache(ttl=300)


CN_STOCK_LIST = None


def _load_cn_stock_list():
    global CN_STOCK_LIST
    if CN_STOCK_LIST is None:
        try:
            import akshare as ak
            df = ak.stock_info_a_code_name()
            CN_STOCK_LIST = [
                {"symbol": row["code"], "name": row["name"]}
                for _, row in df.iterrows()
            ]
        except Exception:
            CN_STOCK_LIST = []
    return CN_STOCK_LIST


class BaseStockProvider(ABC):
    @abstractmethod
    async def search(self, query: str) -> list[SearchResult]:
        ...

    @abstractmethod
    async def get_overview(self, symbol: str) -> StockOverview:
        ...

    @abstractmethod
    async def get_history(self, symbol: str, period: str, interval: str) -> list[KlineData]:
        ...


class YFinanceProvider(BaseStockProvider):
    async def search(self, query: str) -> list[SearchResult]:
        cache_key = f"search_us_{query.lower()}"
        cached = _cache.get(cache_key)
        if cached is not None:
            return cached

        try:
            ticker = yf.Ticker(query.upper())
            info = ticker.info or {}
            if info.get("symbol"):
                result = [
                    SearchResult(
                        symbol=info["symbol"],
                        name=info.get("longName") or info.get("shortName") or info["symbol"],
                        market="us",
                    )
                ]
                _cache.set(cache_key, result)
                return result
        except Exception:
            pass
        return []

    async def get_overview(self, symbol: str) -> StockOverview:
        cache_key = f"overview_us_{symbol.upper()}"
        cached = _cache.get(cache_key)
        if cached is not None:
            return StockOverview(**cached) if isinstance(cached, dict) else cached

        try:
            ticker = yf.Ticker(symbol.upper())
            info = ticker.info or {}
            price = info.get("currentPrice") or info.get("regularMarketPrice") or info.get("previousClose")

            result = StockOverview(
                symbol=info.get("symbol", symbol.upper()),
                name=info.get("longName") or info.get("shortName") or symbol,
                market="us",
                current_price=price,
                change=info.get("regularMarketChange"),
                change_percent=info.get("regularMarketChangePercent"),
                open=info.get("regularMarketOpen") or info.get("open"),
                high=info.get("dayHigh") or info.get("regularMarketDayHigh"),
                low=info.get("dayLow") or info.get("regularMarketDayLow"),
                volume=info.get("volume") or info.get("regularMarketVolume"),
                market_cap=info.get("marketCap"),
                pe_ratio=info.get("trailingPE") or info.get("forwardPE"),
                pb_ratio=info.get("priceToBook"),
                eps=info.get("trailingEps"),
                dividend_yield=info.get("dividendYield"),
                avg_volume=info.get("averageVolume"),
                day_high=info.get("dayHigh") or info.get("regularMarketDayHigh"),
                day_low=info.get("dayLow") or info.get("regularMarketDayLow"),
                previous_close=info.get("regularMarketPreviousClose") or info.get("previousClose"),
                currency=info.get("currency", "USD"),
                sector=info.get("sector"),
                industry=info.get("industry"),
                description=info.get("longBusinessSummary"),
                website=info.get("website"),
            )
            _cache.set(cache_key, result.model_dump())
            return result
        except Exception as e:
            return StockOverview(symbol=symbol.upper(), name=symbol.upper(), market="us", currency="USD")

    async def get_history(self, symbol: str, period: str, interval: str) -> list[KlineData]:
        cache_key = f"history_us_{symbol.upper()}_{period}_{interval}"
        cached = _cache.get(cache_key)
        if cached is not None:
            return cached

        try:
            ticker = yf.Ticker(symbol.upper())
            df = ticker.history(period=period, interval=interval)
            if df.empty:
                return []
            result = []
            for idx, row in df.iterrows():
                result.append(KlineData(
                    date=idx.strftime("%Y-%m-%d") if interval in ("1d", "1wk", "1mo") else idx.strftime("%Y-%m-%d %H:%M"),
                    open=float(row["Open"]),
                    high=float(row["High"]),
                    low=float(row["Low"]),
                    close=float(row["Close"]),
                    volume=int(row["Volume"]),
                ))
            _cache.set(cache_key, result)
            return result
        except Exception:
            return []


class AkShareProvider(BaseStockProvider):
    async def search(self, query: str) -> list[SearchResult]:
        results = []
        stocks = _load_cn_stock_list()
        for s in stocks:
            if query.lower() in s["symbol"].lower() or query.lower() in s["name"].lower():
                results.append(SearchResult(
                    symbol=s["symbol"],
                    name=s["name"],
                    market="cn",
                ))
            if len(results) >= 10:
                break
        return results

    async def get_overview(self, symbol: str) -> StockOverview:
        try:
            import akshare as ak
            df = ak.stock_individual_info_em(symbol=symbol)
            info = {}
            for _, row in df.iterrows():
                info[row["item"]] = row["value"]
            return StockOverview(
                symbol=symbol,
                name=info.get("股票简称", symbol),
                market="cn",
                current_price=float(info.get("最新价", 0)) if info.get("最新价") else None,
                pe_ratio=float(info.get("市盈率-动态", 0)) if info.get("市盈率-动态") else None,
                market_cap=float(info.get("总市值", 0)) if info.get("总市值") else None,
                currency="CNY",
            )
        except Exception:
            return StockOverview(symbol=symbol, name=symbol, market="cn", currency="CNY")

    async def get_history(self, symbol: str, period: str, interval: str) -> list[KlineData]:
        try:
            import akshare as ak
            period_map = {"1mo": "monthly", "3mo": "monthly", "6mo": "daily", "1y": "daily", "5y": "weekly"}
            actual_period = period_map.get(period, "daily")
            df = ak.stock_zh_a_hist(symbol=symbol, period=actual_period, adjust="qfq")
            if df is None or df.empty:
                return []

            limit_map = {"1mo": 30, "3mo": 90, "6mo": 180, "1y": 250, "5y": 1250}
            limit = limit_map.get(period, 250)
            df = df.tail(limit)

            result = []
            for _, row in df.iterrows():
                result.append(KlineData(
                    date=str(row["日期"]),
                    open=float(row["开盘"]),
                    high=float(row["最高"]),
                    low=float(row["最低"]),
                    close=float(row["收盘"]),
                    volume=int(row["成交量"]),
                ))
            return result
        except Exception:
            return []


class StockService:
    def __init__(self):
        self._providers: dict[str, BaseStockProvider] = {
            "us": YFinanceProvider(),
            "cn": AkShareProvider(),
        }

    def _detect_market(self, symbol: str) -> str:
        if symbol.isdigit() and len(symbol) == 6:
            return "cn"
        return "us"

    def _get_provider(self, market: str | None, symbol: str) -> BaseStockProvider:
        mkt = market or self._detect_market(symbol)
        return self._providers.get(mkt, self._providers["us"])

    async def search(self, query: str, market: str | None = None) -> list[SearchResult]:
        if market:
            provider = self._providers.get(market, self._providers["us"])
            return await provider.search(query)
        results = []
        for mkt, provider in self._providers.items():
            results.extend(await provider.search(query))
        return results[:20]

    async def get_overview(self, symbol: str, market: str | None = None) -> StockOverview:
        provider = self._get_provider(market, symbol)
        return await provider.get_overview(symbol)

    async def get_history(self, symbol: str, market: str | None = None, period: str = "6mo", interval: str = "1d") -> list[KlineData]:
        provider = self._get_provider(market, symbol)
        return await provider.get_history(symbol, period, interval)


stock_service = StockService()
