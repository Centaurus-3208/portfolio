from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..database import get_db
from ..repositories import dataset_repo
from ..schemas import (
    DatasetOut,
    PanelOut,
    PreviewOut,
    ProjectOut,
    QualityOut,
    VariableOut,
    VariableUpdate,
)
from ..services import dataset_service, project_service

router = APIRouter(prefix="/api", tags=["datasets"])


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)):
    return [dataset_repo.get_or_create_default_project(db)]


@router.post("/projects/demo")
def load_demo_project(db: Session = Depends(get_db)):
    """一键加载完整演示项目（数据集 + 变量角色 + 模型 + 表格），幂等。"""
    try:
        return project_service.load_demo_project(db)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/datasets/upload", response_model=DatasetOut)
async def upload_dataset(
    file: UploadFile = File(...),
    name: str | None = None,
    db: Session = Depends(get_db),
):
    try:
        return dataset_service.upload(db, file, name)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/datasets", response_model=list[DatasetOut])
def list_datasets(db: Session = Depends(get_db)):
    return dataset_repo.list_datasets(db)


@router.get("/datasets/{dataset_id}", response_model=DatasetOut)
def get_dataset(dataset_id: int, db: Session = Depends(get_db)):
    ds = dataset_repo.get_dataset(db, dataset_id)
    if ds is None:
        raise HTTPException(status_code=404, detail="Dataset 不存在")
    return ds


@router.post("/datasets/demo", response_model=DatasetOut)
def load_demo(db: Session = Depends(get_db)):
    return dataset_service.load_demo(db)


@router.get("/datasets/{dataset_id}/preview", response_model=PreviewOut)
def preview_dataset(
    dataset_id: int,
    page: int = 1,
    page_size: int = 50,
    search: str = "",
    sort_col: str = "",
    sort_dir: str = "asc",
    db: Session = Depends(get_db),
):
    try:
        return dataset_service.preview(
            db,
            dataset_id,
            page=page,
            page_size=page_size,
            search=search,
            sort_col=sort_col,
            sort_dir=sort_dir,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/datasets/{dataset_id}/quality", response_model=QualityOut)
def quality_dataset(dataset_id: int, db: Session = Depends(get_db)):
    try:
        return dataset_service.quality(db, dataset_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/datasets/{dataset_id}/variables", response_model=list[VariableOut])
def list_variables(dataset_id: int, db: Session = Depends(get_db)):
    return dataset_repo.list_variables(db, dataset_id)


@router.put("/variables/{variable_id}", response_model=VariableOut)
def update_variable(
    variable_id: int,
    payload: VariableUpdate,
    db: Session = Depends(get_db),
):
    var = dataset_repo.get_variable(db, variable_id)
    if var is None:
        raise HTTPException(status_code=404, detail="变量不存在")
    return dataset_repo.update_variable(
        db,
        var,
        label=payload.label,
        role=payload.role,
        description=payload.description,
    )


@router.get("/datasets/{dataset_id}/panel", response_model=PanelOut)
def panel_dataset(dataset_id: int, db: Session = Depends(get_db)):
    try:
        return dataset_service.panel(db, dataset_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
