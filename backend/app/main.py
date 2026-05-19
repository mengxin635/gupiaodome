from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.base import Base
from app.db.session import engine
from app.api.routes import stocks, analysis, chat, compare, favorites


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


app = FastAPI(title=settings.APP_NAME, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stocks.router)
app.include_router(analysis.router)
app.include_router(chat.router)
app.include_router(compare.router)
app.include_router(favorites.router)


@app.get("/api/health")
async def health():
    return {"status": "ok", "app": settings.APP_NAME}


@app.get("/api/models")
async def list_models():
    """返回可用模型列表（前端下拉选项）"""
    models = settings.get_models()
    return [
        {"id": m["id"], "name": m["name"], "provider": m.get("provider", "")}
        for m in models
    ]


# 挂载前端静态文件（生产构建优先，开发源码兜底）
from fastapi.staticfiles import StaticFiles
import os

frontend_root = os.path.join(os.path.dirname(__file__), "..", "..", "frontend")
dist_dir = os.path.join(frontend_root, "dist")
dev_dir = os.path.join(frontend_root, "")

if os.path.isdir(dist_dir) and os.path.exists(os.path.join(dist_dir, "index.html")):
    app.mount("/", StaticFiles(directory=dist_dir, html=True), name="frontend_dist")
elif os.path.isdir(frontend_root) and os.path.exists(os.path.join(frontend_root, "index.html")):
    app.mount("/", StaticFiles(directory=frontend_root, html=True), name="frontend_dev")
