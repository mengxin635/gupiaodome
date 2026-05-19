from datetime import datetime

from pydantic import BaseModel


class AnalysisSection(BaseModel):
    title: str
    content: str


class AnalysisReport(BaseModel):
    symbol: str
    generated_at: datetime
    provider: str
    sections: list[AnalysisSection]
    risk_level: str | None = None  # "low" | "medium" | "high"


class AnalysisRequest(BaseModel):
    market: str = "us"
