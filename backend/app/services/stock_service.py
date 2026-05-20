import json
import re
import time
from abc import ABC, abstractmethod

import requests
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


def _safe_float(val: str) -> float | None:
    try:
        return float(val)
    except (ValueError, TypeError):
        return None


def _safe_int(val: str) -> int | None:
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return None


CN_STOCK_LIST = None
_CN_STOCK_LIST_LOADING = False


def _load_cn_stock_list():
    global CN_STOCK_LIST, _CN_STOCK_LIST_LOADING
    if CN_STOCK_LIST is not None:
        return CN_STOCK_LIST
    if _CN_STOCK_LIST_LOADING:
        return []  # 正在加载中，避免并发重复加载
    _CN_STOCK_LIST_LOADING = True
    try:
        import akshare as ak
        df = ak.stock_info_a_code_name()
        CN_STOCK_LIST = [
            {"symbol": row["code"], "name": row["name"]}
            for _, row in df.iterrows()
        ]
    except Exception:
        CN_STOCK_LIST = None  # 失败保留 None，下次请求重试
    finally:
        _CN_STOCK_LIST_LOADING = False
    return CN_STOCK_LIST or []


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


class SinaFinanceProvider(BaseStockProvider):
    """美股数据提供者 — 基于新浪财经 API（国内可访问）"""

    SINA_QUOTE_URL = "https://hq.sinajs.cn/list=gb_{symbol}"
    SINA_KLINE_URL = "https://stock.finance.sina.com.cn/usstock/api/json_v2.php/US_MinKService.getDailyK?symbol={symbol}&datalen={count}"

    @staticmethod
    def _parse_us_quote(raw: str) -> dict | None:
        match = re.search(r'"([^"]*)"', raw)
        if not match:
            return None
        fields = match.group(1).split(",")
        if len(fields) < 10 or fields[0] == "":
            return None
        return {
            "name": fields[0],
            "price": _safe_float(fields[1]),
            "change_pct": _safe_float(fields[2]),
            "change": _safe_float(fields[4]),
            "open": _safe_float(fields[5]),
            "high": _safe_float(fields[6]),
            "low": _safe_float(fields[7]),
            "volume": _safe_int(fields[10]),
        }

    async def search(self, query: str) -> list[SearchResult]:
        cache_key = f"search_us_sina_{query.lower()}"
        cached = _cache.get(cache_key)
        if cached is not None:
            return cached

        try:
            sym = query.upper().strip()
            resp = requests.get(
                self.SINA_QUOTE_URL.format(symbol=sym.lower()),
                headers={"Referer": "https://finance.sina.com.cn"},
                timeout=10,
            )
            resp.encoding = "gbk"
            data = self._parse_us_quote(resp.text)
            if data and data["name"]:
                result = [SearchResult(symbol=sym, name=data["name"], market="us")]
                _cache.set(cache_key, result)
                return result
        except Exception:
            pass
        return []

    async def get_overview(self, symbol: str) -> StockOverview:
        sym = symbol.upper()
        cache_key = f"overview_us_sina_{sym}"
        cached = _cache.get(cache_key)
        if cached is not None:
            return StockOverview(**cached) if isinstance(cached, dict) else cached

        try:
            resp = requests.get(
                self.SINA_QUOTE_URL.format(symbol=sym.lower()),
                headers={"Referer": "https://finance.sina.com.cn"},
                timeout=10,
            )
            resp.encoding = "gbk"
            data = self._parse_us_quote(resp.text)
            if not data:
                return StockOverview(symbol=sym, name=sym, market="us", currency="USD")

            price = data["price"]
            change_pct = data.get("change_pct")
            change = data.get("change")
            open_p = data.get("open")
            high = data.get("high")
            low = data.get("low")
            volume = data.get("volume")

            prev_close = None
            if price and change_pct is not None:
                prev_close = round(price / (1 + change_pct / 100), 4)
            elif price and change is not None:
                prev_close = price - change

            result = StockOverview(
                symbol=sym,
                name=data.get("name", sym),
                market="us",
                currency="USD",
                current_price=price,
                change=change,
                change_percent=change_pct,
                open=open_p,
                high=high,
                low=low,
                previous_close=prev_close,
                volume=volume,
                day_high=high,
                day_low=low,
            )
            _cache.set(cache_key, result.model_dump())
            return result
        except Exception:
            return StockOverview(symbol=sym, name=sym, market="us", currency="USD")

    async def get_history(self, symbol: str, period: str, interval: str) -> list[KlineData]:
        sym = symbol.upper()
        cache_key = f"history_us_sina_{sym}_{period}"
        cached = _cache.get(cache_key)
        if cached is not None:
            return cached

        try:
            period_days = {"1mo": 30, "3mo": 90, "6mo": 180, "1y": 250, "5y": 1250}
            count = period_days.get(period, 180)

            resp = requests.get(
                self.SINA_KLINE_URL.format(symbol=sym.lower(), count=count),
                headers={"Referer": "https://finance.sina.com.cn"},
                timeout=15,
            )
            rows = resp.json()
            if not rows or not isinstance(rows, list):
                return []

            rows = rows[-count:]

            result = []
            for r in rows:
                result.append(KlineData(
                    date=r["d"],
                    open=float(r["o"]),
                    high=float(r["h"]),
                    low=float(r["l"]),
                    close=float(r["c"]),
                    volume=int(r["v"]),
                ))
            _cache.set(cache_key, result)
            return result
        except Exception:
            return []


class SinaCNProvider(BaseStockProvider):
    """A股数据提供者 — 基于新浪财经 API（国内可访问）"""

    SINA_QUOTE_URL = "https://hq.sinajs.cn/list={prefix}{symbol}"
    SINA_KLINE_URL = "https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol={prefix}{symbol}&scale=240&ma=no&datalen={count}"

    @staticmethod
    def _get_prefix(symbol: str) -> str:
        return "sh" if symbol.startswith(("6", "5")) else "sz"

    @staticmethod
    def _sina_code(symbol: str) -> str:
        return f"{SinaCNProvider._get_prefix(symbol)}{symbol}"

    @staticmethod
    def _parse_cn_quote(raw: str) -> dict | None:
        match = re.search(r'"([^"]*)"', raw)
        if not match:
            return None
        fields = match.group(1).split(",")
        if len(fields) < 10 or fields[0] == "":
            return None
        return {
            "name": fields[0],
            "open": _safe_float(fields[1]),
            "prev_close": _safe_float(fields[2]),
            "price": _safe_float(fields[3]),
            "high": _safe_float(fields[4]),
            "low": _safe_float(fields[5]),
            "volume": _safe_int(fields[8]),
        }

    async def search(self, query: str) -> list[SearchResult]:
        results: list[SearchResult] = []

        # 1) 代码精确搜索 — 通过 Sina API 验证股票真实存在
        q = query.strip()
        if q.isdigit() and len(q) == 6:
            try:
                code = self._sina_code(q)
                resp = requests.get(
                    self.SINA_QUOTE_URL.format(prefix=self._get_prefix(q), symbol=q),
                    headers={"Referer": "https://finance.sina.com.cn"},
                    timeout=8,
                )
                resp.encoding = "gbk"
                data = self._parse_cn_quote(resp.text)
                if data and data.get("name"):
                    return [SearchResult(symbol=q, name=data["name"], market="cn")]
            except Exception:
                pass

        # 2) 名称/模糊搜索 — 通过 akshare 股票列表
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
        # 先从缓存获取股票名称
        stocks = _load_cn_stock_list()
        name = symbol
        for s in stocks:
            if s["symbol"] == symbol:
                name = s["name"]
                break

        cache_key = f"overview_cn_sina_{symbol}"
        cached = _cache.get(cache_key)
        if cached is not None:
            return StockOverview(**cached) if isinstance(cached, dict) else cached

        try:
            code = self._sina_code(symbol)
            resp = requests.get(
                self.SINA_QUOTE_URL.format(prefix=self._get_prefix(symbol), symbol=symbol),
                headers={"Referer": "https://finance.sina.com.cn"},
                timeout=10,
            )
            resp.encoding = "gbk"
            data = self._parse_cn_quote(resp.text)
            if not data:
                return StockOverview(symbol=symbol, name=name, market="cn", currency="CNY")

            price = data.get("price")
            prev_close = data.get("prev_close")
            open_p = data.get("open")
            high = data.get("high")
            low = data.get("low")
            volume = data.get("volume")

            change = None
            change_pct = None
            if price is not None and prev_close is not None and prev_close != 0:
                change = round(price - prev_close, 4)
                change_pct = round((change / prev_close) * 100, 4)

            result = StockOverview(
                symbol=symbol,
                name=data.get("name", name),
                market="cn",
                currency="CNY",
                current_price=price,
                change=change,
                change_percent=change_pct,
                open=open_p,
                high=high,
                low=low,
                previous_close=prev_close,
                volume=volume,
                day_high=high,
                day_low=low,
            )
            _cache.set(cache_key, result.model_dump())
            return result
        except Exception:
            return StockOverview(symbol=symbol, name=name, market="cn", currency="CNY")

    async def get_history(self, symbol: str, period: str, interval: str) -> list[KlineData]:
        cache_key = f"history_cn_sina_{symbol}_{period}"
        cached = _cache.get(cache_key)
        if cached is not None:
            return cached

        try:
            period_days = {"1mo": 30, "3mo": 90, "6mo": 180, "1y": 250, "5y": 1250}
            count = period_days.get(period, 180)

            code = self._sina_code(symbol)
            resp = requests.get(
                self.SINA_KLINE_URL.format(prefix=self._get_prefix(symbol), symbol=symbol, count=count),
                headers={"Referer": "https://finance.sina.com.cn"},
                timeout=15,
            )
            rows = resp.json()
            if not rows or not isinstance(rows, list):
                return []

            result = []
            for r in rows:
                result.append(KlineData(
                    date=r["day"],
                    open=float(r["open"]),
                    high=float(r["high"]),
                    low=float(r["low"]),
                    close=float(r["close"]),
                    volume=int(r["volume"]),
                ))
            _cache.set(cache_key, result)
            return result
        except Exception:
            return []


class StockService:
    def __init__(self):
        self._providers: dict[str, BaseStockProvider] = {
            "us": SinaFinanceProvider(),
            "cn": SinaCNProvider(),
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
