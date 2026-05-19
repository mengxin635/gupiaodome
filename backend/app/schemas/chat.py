from pydantic import BaseModel


class ChatRequest(BaseModel):
    symbol: str
    message: str
    market: str = "us"
    conversation_id: str | None = None


class ChatDelta(BaseModel):
    delta: str
    done: bool = False
    conversation_id: str | None = None
