"""回归的请求 / 响应模型。"""
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class OLSRequest(BaseModel):
    dataset_id: int
    name: str = "OLS"
    dependent: str
    independents: list[str] = Field(min_length=1)
    controls: list[str] = []
    se: str = "conventional"  # conventional / hc1 / hc3 / clustered
    cluster: str | None = None


class FixedEffectsRequest(BaseModel):
    dataset_id: int
    name: str = "Fixed Effects"
    dependent: str
    independents: list[str] = Field(min_length=1)
    controls: list[str] = []
    entity_variable: str
    time_variable: str
    effects: list[str] = ["entity"]  # entity / time / 两者 = two-way
    cluster: str | None = None


class ResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    variable: str
    coefficient: float
    std_error: float | None
    t_stat: float | None
    p_value: float | None
    ci_lower: float | None
    ci_upper: float | None
    significance: str

    observations: int | None
    r_squared: float | None
    adjusted_r_squared: float | None
    within_r_squared: float | None
    f_statistic: float | None
    entities: int | None


class ModelOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int
    name: str
    model_type: str
    dependent_variable: str
    independent_variables: list[str]
    controls: list[str]
    fixed_effects: list[str]
    standard_error_type: str
    cluster_variable: str | None
    entity_variable: str | None
    time_variable: str | None
    created_at: datetime
    results: list[ResultOut] = []
