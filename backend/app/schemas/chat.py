from pydantic import BaseModel


class ChatRequest(BaseModel):
    symbol: str
    message: str
    market: str | None = None
    conversation_id: str | None = None
    model_id: str = ""  # 留空则用默认模型


class ChatDelta(BaseModel):
    delta: str
    done: bool = False
    conversation_id: str | None = None
