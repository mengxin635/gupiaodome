from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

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
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stocks.router)
app.include_router(analysis.router)
app.include_router(chat.router)
app.include_router(compare.router)
app.include_router(favorites.router)

# 静态资源
frontend_root = os.path.join(os.path.dirname(__file__), "..", "..", "frontend")
dist_dir = os.path.join(frontend_root, "dist")
dist_assets = os.path.join(dist_dir, "assets")

if os.path.isdir(dist_assets):
    app.mount("/assets", StaticFiles(directory=dist_assets), name="frontend_assets")


@app.get("/api/health")
async def health():
    import os
    return {"status": "ok", "app": settings.APP_NAME, "pid": os.getpid()}


@app.get("/api/models")
async def list_models():
    models = settings.get_models()
    return [
        {"id": m["id"], "name": m["name"], "provider": m.get("provider", "")}
        for m in models
    ]


@app.get("/")
async def serve_root():
    """根路径"""
    index_file = os.path.join(dist_dir, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    dev_index = os.path.join(frontend_root, "index.html")
    if os.path.exists(dev_index):
        return FileResponse(dev_index)
    return {"detail": "Not Found"}


@app.get("/{full_path:path}")
async def serve_frontend(full_path: str):
    """SPA 回退 — 所有非 API 路由返回 index.html"""
    if full_path.startswith("api/"):
        return {"detail": "Not Found"}

    index_file = os.path.join(dist_dir, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)

    dev_index = os.path.join(frontend_root, "index.html")
    if os.path.exists(dev_index):
        return FileResponse(dev_index)

    return {"detail": "Not Found"}
