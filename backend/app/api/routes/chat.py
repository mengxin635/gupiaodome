import json

from fastapi import APIRouter, Depends
from sse_starlette.sse import EventSourceResponse

from app.api.deps import get_llm, get_llm_by_model
from app.schemas.chat import ChatRequest
from app.services.llm.base import BaseLLMProvider
from app.services.llm.prompts import CHAT_SYSTEM_PROMPT
from app.services.stock_service import stock_service

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("")
async def chat_with_stock(body: ChatRequest):
    llm = get_llm_by_model(body.model_id) if body.model_id else get_llm()
    if not llm:
        async def error_gen():
            yield {"data": json.dumps({"delta": "模型不可用", "done": True}, ensure_ascii=False)}
        return EventSourceResponse(error_gen())

    overview = await stock_service.get_overview(body.symbol, body.market)

    market = body.market or overview.market or "cn"
    system_prompt = CHAT_SYSTEM_PROMPT.format(
        symbol=body.symbol,
        name=overview.name,
        market=market,
        price=overview.current_price or "N/A",
        change_percent=f"{overview.change_percent:.2f}" if overview.change_percent else "N/A",
        indicators_summary="可通过历史数据接口获取",
    )

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": body.message},
    ]

    async def event_generator():
        conv_id = body.conversation_id or f"conv_{body.symbol.lower()}"
        try:
            async for delta in llm.chat_stream(messages):
                event_data = json.dumps({"delta": delta, "done": False}, ensure_ascii=False)
                yield {"data": event_data}
            event_data = json.dumps({"delta": "", "done": True, "conversation_id": conv_id}, ensure_ascii=False)
            yield {"data": event_data}
        except Exception as e:
            event_data = json.dumps({"delta": f"[Error: {str(e)}]", "done": True}, ensure_ascii=False)
            yield {"data": event_data}

    return EventSourceResponse(event_generator())
