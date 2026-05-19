from typing import Any

from pydantic import field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}

    APP_NAME: str = "股票数据分析系统"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./stock_analysis.db"

    # Supabase（面试要求）
    SUPABASE_URL: str = ""
    SUPABASE_KEY: str = ""

    # LLM — 多模型列表（JSON字符串，方便 env 配置）
    LLM_MODELS: str = ""

    # 旧版单模型配置（LLM_MODELS 为空时自动兜底）
    LLM_PROVIDER: str = "openai"
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o"
    ANTHROPIC_API_KEY: str = ""
    ANTHROPIC_MODEL: str = "claude-sonnet-4-20250514"

    # Cache
    CACHE_TTL_SECONDS: int = 300

    def get_models(self) -> list[dict[str, Any]]:
        """解析模型列表，LLM_MODELS 为空时从旧字段自动生成"""
        import json

        if self.LLM_MODELS:
            return json.loads(self.LLM_MODELS)

        # 兜底：从旧配置生成单个模型
        if self.LLM_PROVIDER == "openai" and self.OPENAI_API_KEY:
            return [{
                "id": "openai",
                "name": "GPT-4o",
                "provider": "openai",
                "model": self.OPENAI_MODEL,
                "api_key": self.OPENAI_API_KEY,
            }]
        elif self.LLM_PROVIDER == "anthropic" and self.ANTHROPIC_API_KEY:
            return [{
                "id": "anthropic",
                "name": "Claude Sonnet",
                "provider": "anthropic",
                "model": self.ANTHROPIC_MODEL,
                "api_key": self.ANTHROPIC_API_KEY,
            }]
        return []


settings = Settings()
