"""统计分析的请求模型。"""
from pydantic import BaseModel, Field


class DescriptiveRequest(BaseModel):
    dataset_id: int
    variables: list[str] = Field(min_length=1)
    stats: list[str] | None = None


class CorrelationRequest(BaseModel):
    dataset_id: int
    variables: list[str] = Field(min_length=2)
    method: str = "pearson"


class VifRequest(BaseModel):
    dataset_id: int
    variables: list[str] = Field(min_length=2)
