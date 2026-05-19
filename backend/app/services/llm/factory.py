"""
LLM Provider 工厂 — 支持多模型动态切换
"""
from app.services.llm.base import BaseLLMProvider


def create_provider(model_cfg: dict) -> BaseLLMProvider:
    """根据模型配置创建 Provider"""
    provider_type = model_cfg.get("provider", "openai")
    api_key = model_cfg.get("api_key", "")
    model = model_cfg.get("model", "gpt-4o")
    base_url = model_cfg.get("base_url", "")

    if provider_type == "anthropic":
        from app.services.llm.anthropic_provider import AnthropicProvider
        return AnthropicProvider(api_key=api_key, model=model)

    elif provider_type in ("openai", "openai_compatible"):
        from app.services.llm.openai_provider import OpenAIProvider
        return OpenAIProvider(api_key=api_key, model=model, base_url=base_url or None)

    raise ValueError(f"Unknown provider type: {provider_type}")


# 全局 provider 缓存（按 model_id）
_providers: dict[str, BaseLLMProvider] = {}


def get_provider(model_id: str) -> BaseLLMProvider | None:
    """获取或创建指定模型的 Provider"""
    if model_id in _providers:
        return _providers[model_id]

    from app.core.config import settings
    models = settings.get_models()
    cfg = next((m for m in models if m["id"] == model_id), None)
    if not cfg:
        return None

    _providers[model_id] = create_provider(cfg)
    return _providers[model_id]


def get_default_provider() -> BaseLLMProvider | None:
    """获取第一个可用模型作为默认"""
    from app.core.config import settings
    models = settings.get_models()
    if not models:
        return None
    return get_provider(models[0]["id"])
