from pydantic import BaseModel


class AnalysisRequest(BaseModel):
    market: str = "us"


class AnalysisSection(BaseModel):
    title: str
    content: str


class AnalysisReport(BaseModel):
    symbol: str
    generated_at: str
    provider: str
    summary: str = ""
    sentiment: str | None = None  # "Bullish" | "Neutral" | "Bearish"
    risk_level: str | None = None  # "low" | "medium" | "high"
    sections: list[AnalysisSection] = []  # 保留兼容旧版
