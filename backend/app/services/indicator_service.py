import numpy as np
import pandas as pd


def _to_list(series: pd.Series | np.ndarray) -> list[float | None]:
    result = []
    for v in series:
        if pd.isna(v) or np.isnan(v) if isinstance(v, float) else False:
            result.append(None)
        else:
            result.append(round(float(v), 4))
    return result


def calculate_ma(close_prices: list[float], periods: list[int] | None = None) -> dict[str, list[float | None]]:
    if periods is None:
        periods = [5, 10, 20, 60]
    s = pd.Series(close_prices)
    result = {}
    for p in periods:
        ma = s.rolling(window=p).mean()
        result[f"MA{p}"] = _to_list(ma)
    return result


def calculate_macd(close_prices: list[float], fast: int = 12, slow: int = 26, signal: int = 9) -> dict[str, list[float | None]]:
    s = pd.Series(close_prices)
    ema_fast = s.ewm(span=fast, adjust=False).mean()
    ema_slow = s.ewm(span=slow, adjust=False).mean()
    dif = ema_fast - ema_slow
    dea = dif.ewm(span=signal, adjust=False).mean()
    histogram = 2 * (dif - dea)
    return {
        "DIF": _to_list(dif),
        "DEA": _to_list(dea),
        "MACD": _to_list(histogram),
    }


def calculate_rsi(close_prices: list[float], period: int = 14) -> list[float | None]:
    s = pd.Series(close_prices)
    delta = s.diff()
    gain = delta.where(delta > 0, 0.0)
    loss = (-delta).where(delta < 0, 0.0)
    avg_gain = gain.ewm(alpha=1 / period, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1 / period, adjust=False).mean()
    rs = avg_gain / avg_loss.replace(0, np.nan)
    rsi = 100 - (100 / (1 + rs))
    return _to_list(rsi)


def calculate_boll(close_prices: list[float], period: int = 20, std_dev: int = 2) -> dict[str, list[float | None]]:
    s = pd.Series(close_prices)
    mid = s.rolling(window=period).mean()
    std = s.rolling(window=period).std()
    upper = mid + std_dev * std
    lower = mid - std_dev * std
    return {
        "UPPER": _to_list(upper),
        "MID": _to_list(mid),
        "LOWER": _to_list(lower),
    }


def calculate_kdj(high_prices: list[float], low_prices: list[float], close_prices: list[float],
                  period: int = 9) -> dict[str, list[float | None]]:
    high_s = pd.Series(high_prices)
    low_s = pd.Series(low_prices)
    close_s = pd.Series(close_prices)

    lowest_low = low_s.rolling(window=period).min()
    highest_high = high_s.rolling(window=period).max()

    rsv = ((close_s - lowest_low) / (highest_high - lowest_low).replace(0, np.nan)) * 100

    k = rsv.ewm(alpha=1 / 3, adjust=False).mean()
    d = k.ewm(alpha=1 / 3, adjust=False).mean()
    j = 3 * k - 2 * d

    return {
        "K": _to_list(k),
        "D": _to_list(d),
        "J": _to_list(j),
    }


def calculate_all_indicators(kline_data: list) -> dict:
    closes = [k.close for k in kline_data]
    highs = [k.high for k in kline_data]
    lows = [k.low for k in kline_data]

    return {
        "ma": calculate_ma(closes),
        "macd": calculate_macd(closes),
        "rsi": calculate_rsi(closes),
        "boll": calculate_boll(closes),
        "kdj": calculate_kdj(highs, lows, closes),
    }
