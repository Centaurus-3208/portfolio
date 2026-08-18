"""业务服务层：编排 文件保存 → 读取 → 入库 → 计算，路由保持轻薄。"""
import math
import shutil
import uuid
from pathlib import Path

import pandas as pd
from fastapi import UploadFile
from sqlalchemy.orm import Session

from ..config import settings
from ..engine.demo import build_demo_dataframe
from ..engine.panel import detect_panel
from ..engine.quality import build_quality_report
from ..engine.reader import SUPPORTED_EXTENSIONS, read_dataframe
from ..engine.types import detect_column_type
from ..repositories import dataset_repo


def _save_upload_file(file: UploadFile) -> Path:
    ext = Path(file.filename).suffix.lower()
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"不支持的文件类型: {ext}（仅支持 CSV / XLSX / XLS / DTA）")
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    dest = upload_dir / f"{uuid.uuid4().hex}{ext}"
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return dest


def _records(df: pd.DataFrame) -> list[dict]:
    """把 DataFrame 转成 JSON 安全记录（NaN → None）。"""
    return df.astype(object).where(pd.notna(df), None).to_dict("records")


def register_dataframe(db: Session, df: pd.DataFrame, *, name: str, filename: str, file_path: Path, synthetic: bool = False):
    """把一个 DataFrame 注册成 Dataset + Variable 行。"""
    types = {col: detect_column_type(df[col]) for col in df.columns}
    project = dataset_repo.get_or_create_default_project(db)
    ds = dataset_repo.create_dataset(
        db,
        project_id=project.id,
        name=name,
        filename=filename,
        file_path=str(file_path),
        observations=len(df),
        variables=len(df.columns),
        synthetic=synthetic,
    )
    dataset_repo.create_variables(db, ds.id, types)
    return ds


def upload(db: Session, file: UploadFile, name: str | None = None):
    """保存上传文件并注册为 Dataset。"""
    file_path = _save_upload_file(file)
    df = read_dataframe(file_path)
    display_name = name or Path(file.filename).stem
    return register_dataframe(db, df, name=display_name, filename=file.filename, file_path=file_path)


def load_demo(db: Session):
    """生成并注册演示数据集 demo_panel.csv。"""
    df = build_demo_dataframe()
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    path = upload_dir / "demo_panel.csv"
    df.to_csv(path, index=False, encoding="utf-8")
    return register_dataframe(
        db, df, name="Demo Panel (Synthetic)", filename="demo_panel.csv", file_path=path, synthetic=True
    )


def _load_df(ds) -> pd.DataFrame:
    return read_dataframe(Path(ds.file_path))


def preview(
    db: Session,
    dataset_id: int,
    *,
    page: int = 1,
    page_size: int = 50,
    search: str = "",
    sort_col: str = "",
    sort_dir: str = "asc",
) -> dict:
    ds = dataset_repo.get_dataset(db, dataset_id)
    if ds is None:
        raise ValueError("Dataset 不存在")
    df = _load_df(ds)

    if search:
        mask = df.astype(str).apply(
            lambda row: row.str.contains(search, case=False, na=False).any(), axis=1
        )
        df = df[mask]
    if sort_col in df.columns:
        df = df.sort_values(sort_col, ascending=(sort_dir.lower() != "desc"), kind="stable")

    total = len(df)
    page_size = max(1, min(page_size, 100))
    total_pages = max(1, math.ceil(total / page_size))
    page = max(1, min(page, total_pages))
    start = (page - 1) * page_size
    rows = _records(df.iloc[start : start + page_size])

    columns = [{"name": col, "type": detect_column_type(df[col])} for col in df.columns]
    return {
        "dataset_id": ds.id,
        "observations": ds.observations,
        "columns": columns,
        "rows": rows,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "total_rows": total,
        "missing_total": int(df.isna().sum().sum()),
    }


def quality(db: Session, dataset_id: int) -> dict:
    ds = dataset_repo.get_dataset(db, dataset_id)
    if ds is None:
        raise ValueError("Dataset 不存在")
    report = build_quality_report(_load_df(ds))
    report["dataset_id"] = ds.id
    return report


def panel(db: Session, dataset_id: int) -> dict:
    ds = dataset_repo.get_dataset(db, dataset_id)
    if ds is None:
        raise ValueError("Dataset 不存在")
    variables = dataset_repo.list_variables(db, dataset_id)
    role_map = {v.name: v.role for v in variables}
    entity_col = next((name for name, role in role_map.items() if role == "entity_id"), None)
    time_col = next((name for name, role in role_map.items() if role == "time"), None)
    df = _load_df(ds)
    return detect_panel(df, entity_col, time_col)
