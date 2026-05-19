"""
API 依赖注入
"""
from app.services.llm.base import BaseLLMProvider
from app.services.llm.factory import get_default_provider


def get_llm() -> BaseLLMProvider:
    provider = get_default_provider()
    if provider is None:
        raise RuntimeError("No LLM provider configured. Set LLM_MODELS in .env")
    return provider


def get_llm_by_model(model_id: str) -> BaseLLMProvider | None:
    """按模型 ID 获取 Provider"""
    from app.services.llm.factory import get_provider
    return get_provider(model_id)
