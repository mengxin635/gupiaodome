from app.services.llm.factory import get_llm_provider
from app.services.llm.base import BaseLLMProvider

_llm_provider: BaseLLMProvider | None = None


def get_llm() -> BaseLLMProvider:
    global _llm_provider
    if _llm_provider is None:
        _llm_provider = get_llm_provider()
    return _llm_provider
