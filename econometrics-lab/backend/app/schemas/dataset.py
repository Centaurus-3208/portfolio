"""Pydantic 校验模型：API 出入参的结构化定义。"""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    created_at: datetime


class DatasetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    name: str
    filename: str
    observations: int
    variables: int
    synthetic: bool
    created_at: datetime


class VariableOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    label: str
    type: str
    role: str
    description: str
    order: int


class VariableUpdate(BaseModel):
    label: str | None = Field(default=None, max_length=200)
    role: str | None = None
    description: str | None = Field(default=None, max_length=2000)


class ColumnInfo(BaseModel):
    name: str
    type: str


class PreviewOut(BaseModel):
    dataset_id: int
    observations: int
    columns: list[ColumnInfo]
    rows: list[dict]
    page: int
    page_size: int
    total_pages: int
    total_rows: int
    missing_total: int


class MissingRow(BaseModel):
    variable: str
    missing: int
    missing_pct: float


class OutlierRow(BaseModel):
    variable: str
    outliers: int
    lower_bound: float
    upper_bound: float


class QualityOut(BaseModel):
    dataset_id: int
    observations: int
    variables: int
    missing_rows: list[MissingRow]
    total_missing: int
    duplicate_rows: int
    constant_variables: list[str]
    outliers: list[OutlierRow]
    types: dict[str, str]


class PanelOut(BaseModel):
    ready: bool
    message: str | None = None
    error: str | None = None
    entity_variable: str | None = None
    time_variable: str | None = None
    n_entities: int | None = None
    n_periods: int | None = None
    duplicate_entity_time: int | None = None
    balanced: bool | None = None
    structure: str | None = None
    panel_type: str | None = None
