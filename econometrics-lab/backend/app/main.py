from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.datasets import router as datasets_router
from .api.health import router as health_router
from .api.regression import router as regression_router
from .api.tables import router as tables_router
from .database import Base, SessionLocal, engine
from .repositories import dataset_repo


@asynccontextmanager
async def lifespan(_: FastAPI):
    # 启动时建表，并确保存在一个默认研究项目
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        dataset_repo.get_or_create_default_project(db)
    yield


app = FastAPI(
    title="Econometrics Lab API",
    description="AI-Powered Empirical Research Platform 后端 API",
    version="0.2.0",
    lifespan=lifespan,
)

# 公开研究 API：允许所有来源（无 cookie/凭据，前端通过 NEXT_PUBLIC_BACKEND_URL 直连）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(datasets_router)
app.include_router(regression_router)
app.include_router(tables_router)
