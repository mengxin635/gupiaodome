"""
Supabase 客户端 — 替代 SQLite 处理自选股和分析历史
"""
from supabase import create_client, Client
from app.core.config import settings

_supabase: Client | None = None


def get_supabase() -> Client:
    global _supabase
    if _supabase is None:
        _supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
    return _supabase


def ensure_tables():
    """通过 REST API 初始化表结构（Supabase 不支持 DDL 通过 SDK，需手动建表）"""
    pass  # 表结构通过 Supabase Dashboard SQL Editor 创建
