from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..repositories import regression_repo
from ..schemas import (
    CorrelationRequest,
    DescriptiveRequest,
    FixedEffectsRequest,
    ModelOut,
    OLSRequest,
    VifRequest,
)
from ..services import econometrics_service

router = APIRouter(prefix="/api", tags=["econometrics"])


def _handle(fn):
    """把业务 ValueError 转成 400，禁止 500。"""
    try:
        return fn()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# ---------- 描述统计 / 相关 / VIF ----------
@router.post("/statistics/descriptive")
def descriptive(payload: DescriptiveRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: econometrics_service.descriptive(
            db, payload.dataset_id, payload.variables, payload.stats
        )
    )


@router.post("/statistics/correlation")
def correlation(payload: CorrelationRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: econometrics_service.correlation(
            db, payload.dataset_id, payload.variables, payload.method
        )
    )


@router.post("/statistics/vif")
def vif(payload: VifRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: econometrics_service.vif(db, payload.dataset_id, payload.variables)
    )


# ---------- 回归 ----------
@router.post("/regression/ols")
def regression_ols(payload: OLSRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: econometrics_service.run_ols(
            db,
            dataset_id=payload.dataset_id,
            name=payload.name,
            dependent=payload.dependent,
            independents=payload.independents,
            controls=payload.controls,
            se=payload.se,
            cluster=payload.cluster,
        )
    )


@router.post("/regression/fixed-effects")
def regression_fixed_effects(payload: FixedEffectsRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: econometrics_service.run_fixed_effects(
            db,
            dataset_id=payload.dataset_id,
            name=payload.name,
            dependent=payload.dependent,
            independents=payload.independents,
            controls=payload.controls,
            entity_variable=payload.entity_variable,
            time_variable=payload.time_variable,
            effects=payload.effects,
            cluster=payload.cluster,
        )
    )


# ---------- 模型持久化查询 ----------
@router.get("/models", response_model=list[ModelOut])
def list_models(db: Session = Depends(get_db)):
    return regression_repo.list_models(db)


@router.get("/models/{model_id}", response_model=ModelOut)
def get_model(model_id: int, db: Session = Depends(get_db)):
    model = regression_repo.get_model(db, model_id)
    if model is None:
        raise HTTPException(status_code=404, detail="模型不存在")
    return model
