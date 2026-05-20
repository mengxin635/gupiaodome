from pydantic import BaseModel


class AnalysisRequest(BaseModel):
    market: str | None = None  # None 则自动检测市场
    model_id: str = ""  # 留空则用默认模型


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
