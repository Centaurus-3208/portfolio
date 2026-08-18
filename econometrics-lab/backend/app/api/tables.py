from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from urllib.parse import quote

from ..database import get_db
from ..repositories import dataset_repo, table_repo
from ..schemas import (
    CorrelationTableRequest,
    DescriptiveTableRequest,
    ExportDatasetRequest,
    ExportTableRequest,
    FigureDataRequest,
    OlsLineRequest,
    RegressionTableRequest,
    TableSave,
    TableUpdate,
)
from ..services import econometrics_service, export_service, table_service

router = APIRouter(prefix="/api", tags=["tables"])


def _handle(fn):
    try:
        return fn()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# ---------- 构建预览（不保存） ----------
@router.post("/tables/regression/preview")
def regression_preview(payload: RegressionTableRequest, db: Session = Depends(get_db)):
    return _handle(lambda: table_service.build_regression_table(db, payload.model_ids, payload.decimals))


@router.post("/tables/descriptive/preview")
def descriptive_preview(payload: DescriptiveTableRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: table_service.build_descriptive_table(
            db, payload.dataset_id, payload.variables, payload.stats, payload.decimals
        )
    )


@router.post("/tables/correlation/preview")
def correlation_preview(payload: CorrelationTableRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: table_service.build_correlation_table(
            db, payload.dataset_id, payload.variables, payload.method, payload.decimals
        )
    )


# ---------- 表格 CRUD ----------
@router.get("/tables")
def list_tables(db: Session = Depends(get_db)):
    return [
        {
            "id": t.id,
            "name": t.name,
            "table_number": t.table_number,
            "title": t.title,
            "notes": t.notes,
            "table_type": t.table_type,
            "decimals": t.decimals,
            "model_ids": [tm.model_id for tm in t.table_models],
            "config": t.config,
            "created_at": t.created_at,
        }
        for t in table_repo.list_tables(db)
    ]


@router.post("/tables")
def save_table(payload: TableSave, db: Session = Depends(get_db)):
    project = dataset_repo.get_or_create_default_project(db)
    table = table_repo.create_table(
        db,
        project_id=project.id,
        name=payload.name,
        table_number=payload.table_number,
        title=payload.title,
        notes=payload.notes,
        table_type=payload.table_type,
        decimals=payload.decimals,
        config=payload.config,
        model_ids=payload.model_ids if payload.table_type == "regression" else None,
    )
    return {
        "id": table.id,
        "name": table.name,
        "table_number": table.table_number,
        "title": table.title,
        "notes": table.notes,
        "table_type": table.table_type,
        "decimals": table.decimals,
        "model_ids": [tm.model_id for tm in table.table_models],
        "created_at": table.created_at,
    }


@router.get("/tables/{table_id}")
def get_table(table_id: int, db: Session = Depends(get_db)):
    table = table_repo.get_table(db, table_id)
    if table is None:
        raise HTTPException(status_code=404, detail="表格不存在")
    content = table_service.build_saved_table(db, table)
    return {
        "id": table.id,
        "name": table.name,
        "table_number": table.table_number,
        "title": table.title,
        "notes": table.notes,
        "table_type": table.table_type,
        "decimals": table.decimals,
        "model_ids": [tm.model_id for tm in table.table_models],
        "created_at": table.created_at,
        "content": content,
    }


@router.put("/tables/{table_id}")
def update_table(table_id: int, payload: TableUpdate, db: Session = Depends(get_db)):
    table = table_repo.get_table(db, table_id)
    if table is None:
        raise HTTPException(status_code=404, detail="表格不存在")
    fields = payload.model_dump(exclude_none=True)
    model_ids = fields.pop("model_ids", None)
    table = table_repo.update_table(db, table, **fields)
    if model_ids is not None:
        table_repo.replace_table_models(db, table, model_ids)
    return {"id": table.id}


@router.delete("/tables/{table_id}")
def delete_table(table_id: int, db: Session = Depends(get_db)):
    table = table_repo.get_table(db, table_id)
    if table is None:
        raise HTTPException(status_code=404, detail="表格不存在")
    table_repo.delete_table(db, table)
    return {"deleted": table_id}


# ---------- 图形数据 ----------
@router.post("/figures/data")
def figure_data(payload: FigureDataRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: econometrics_service.figure_data(db, payload.dataset_id, payload.variables, payload.limit)
    )


@router.post("/figures/ols-line")
def ols_line(payload: OlsLineRequest, db: Session = Depends(get_db)):
    return _handle(
        lambda: econometrics_service.ols_line(db, payload.dataset_id, payload.x, payload.y)
    )


# ---------- 导出 ----------
def _file_response(data: bytes, filename: str, mime: str) -> Response:
    return Response(
        content=data,
        media_type=mime,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )


@router.post("/export/table")
def export_table(payload: ExportTableRequest, db: Session = Depends(get_db)):
    try:
        data, filename, mime = export_service.export_table(db, payload.table_id, payload.format)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _file_response(data, filename, mime)


@router.post("/export/dataset")
def export_dataset(payload: ExportDatasetRequest, db: Session = Depends(get_db)):
    try:
        data, filename, mime = export_service.export_dataset(db, payload.dataset_id, payload.format)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _file_response(data, filename, mime)
