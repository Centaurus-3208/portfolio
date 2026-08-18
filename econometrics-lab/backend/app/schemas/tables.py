"""研究表格与图形的请求/响应模型。"""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class RegressionTableRequest(BaseModel):
    model_ids: list[int] = Field(min_length=1)
    decimals: int = 3


class DescriptiveTableRequest(BaseModel):
    dataset_id: int
    variables: list[str] = Field(min_length=1)
    stats: list[str] | None = None
    decimals: int = 3


class CorrelationTableRequest(BaseModel):
    dataset_id: int
    variables: list[str] = Field(min_length=2)
    method: str = "pearson"
    decimals: int = 3


class TableSave(BaseModel):
    name: str
    table_number: int = 1
    title: str = ""
    notes: str = ""
    table_type: str = "regression"  # regression / descriptive / correlation
    decimals: int = 3
    model_ids: list[int] = []
    config: dict | None = None


class TableUpdate(BaseModel):
    name: str | None = None
    table_number: int | None = None
    title: str | None = None
    notes: str | None = None
    decimals: int | None = None
    model_ids: list[int] | None = None


class TableOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    table_number: int
    title: str
    notes: str
    table_type: str
    decimals: int
    config: dict | None
    created_at: datetime


class FigureDataRequest(BaseModel):
    dataset_id: int
    variables: list[str] = Field(min_length=1)
    limit: int = 2000


class OlsLineRequest(BaseModel):
    dataset_id: int
    x: str
    y: str


class ExportTableRequest(BaseModel):
    table_id: int
    format: str  # csv / xlsx / latex / html


class ExportDatasetRequest(BaseModel):
    dataset_id: int
    format: str  # csv / xlsx
