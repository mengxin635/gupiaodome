import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from app.api.deps import get_llm, get_llm_by_model
from app.db.supabase_client import get_supabase
from app.schemas.analysis import AnalysisReport, AnalysisRequest
from app.services.llm.base import BaseLLMProvider
from app.services.llm.prompts import ANALYSIS_SYSTEM_PROMPT
from app.services.stock_service import stock_service
from app.services.indicator_service import calculate_all_indicators

router = APIRouter(prefix="/api/analysis", tags=["analysis"])

ANALYSIS_SCHEMA = {
    "type": "object",
    "properties": {
        "summary": {"type": "string"},
        "sentiment": {"type": "string", "enum": ["Bullish", "Neutral", "Bearish"]},
        "risk_level": {"type": "string", "enum": ["low", "medium", "high"]},
    },
    "required": ["summary", "sentiment", "risk_level"],
}


@router.post("/{symbol}", response_model=AnalysisReport)
async def generate_analysis(
    symbol: str,
    body: AnalysisRequest = AnalysisRequest(),
):
    # 模型切换
    llm = get_llm_by_model(body.model_id) if body.model_id else get_llm()
    if not llm:
        return AnalysisReport(
            symbol=symbol,
            generated_at=datetime.now(timezone.utc).isoformat(),
            provider="error",
            summary=f"模型不可用: {body.model_id}",
        )

    overview = await stock_service.get_overview(symbol, body.market)
    history = await stock_service.get_history(symbol, body.market, period="6mo")
    indicators = calculate_all_indicators(history)

    stock_data_json = overview.model_dump_json(indent=2, exclude_none=True)

    indicators_summary = {
        "ma": {k: v[-1] for k, v in indicators.get("ma", {}).items() if v and v[-1] is not None},
        "macd": {k: v[-1] for k, v in indicators.get("macd", {}).items() if v and v[-1] is not None},
        "rsi": indicators.get("rsi", [None])[-1] if indicators.get("rsi") else None,
        "boll": {k: v[-1] for k, v in indicators.get("boll", {}).items() if v and v[-1] is not None},
        "kdj": {k: v[-1] for k, v in indicators.get("kdj", {}).items() if v and v[-1] is not None},
    }

    user_prompt = f"""请分析以下股票：

基本信息：
{stock_data_json}

当前技术指标数值：
{json.dumps(indicators_summary, indent=2, ensure_ascii=False)}

请按照系统提示的格式生成分析报告。"""

    messages = [
        {"role": "system", "content": ANALYSIS_SYSTEM_PROMPT},
        {"role": "user", "content": user_prompt},
    ]

    try:
        result = await llm.chat_structured(messages, output_schema=ANALYSIS_SCHEMA)

        provider_name = getattr(llm, 'provider_name', 'unknown')

        report = AnalysisReport(
            symbol=symbol,
            generated_at=datetime.now(timezone.utc).isoformat(),
            provider=provider_name,
            summary=result.get("summary", ""),
            sentiment=result.get("sentiment"),
            risk_level=result.get("risk_level"),
        )

        # 存入 Supabase analysis_history
        try:
            supabase = get_supabase()
            supabase.table("analysis_history").insert({
                "stock_symbol": symbol,
                "analysis_type": "full",
                "content": json.dumps(result, ensure_ascii=False),
                "provider": provider_name,
            }).execute()
        except Exception:
            pass  # 存储失败不影响返回

        return report

    except Exception as e:
        return AnalysisReport(
            symbol=symbol,
            generated_at=datetime.now(timezone.utc).isoformat(),
            provider="error",
            summary=f"分析失败: {str(e)}",
        )
