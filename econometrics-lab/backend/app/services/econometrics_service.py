"""计量服务层：编排 读取数据 → 调用 econometrics 引擎 → 持久化 → 返回结构化结果。"""
from pathlib import Path

import pandas as pd
from sqlalchemy.orm import Session

from econometrics import correlation as corr_engine
from econometrics import descriptive as desc_engine
from econometrics import diagnostics as diag_engine
from econometrics import fixed_effects as fe_engine
from econometrics import ols as ols_engine

from ..engine.reader import read_dataframe
from ..repositories import dataset_repo, regression_repo


def _load_df(db: Session, dataset_id: int) -> pd.DataFrame:
    ds = dataset_repo.get_dataset(db, dataset_id)
    if ds is None:
        raise ValueError("Dataset 不存在")
    return read_dataframe(Path(ds.file_path))


# ---------- 描述统计 / 相关 / VIF ----------
def descriptive(db: Session, dataset_id: int, variables: list[str], stats: list[str] | None):
    return desc_engine.descriptive(_load_df(db, dataset_id), variables, stats)


def correlation(db: Session, dataset_id: int, variables: list[str], method: str):
    return corr_engine.correlation(_load_df(db, dataset_id), variables, method)


def vif(db: Session, dataset_id: int, variables: list[str]):
    return diag_engine.vif(_load_df(db, dataset_id), variables)


# ---------- 图形数据 ----------
def figure_data(db: Session, dataset_id: int, variables: list[str], limit: int = 2000) -> dict:
    """返回指定变量的原始数据点，供 Histogram / Scatter / Time Series 使用。"""
    df = _load_df(db, dataset_id)
    available = [v for v in variables if v in df.columns]
    if not available:
        raise ValueError("没有可用的变量")
    limit = max(1, min(limit, 5000))
    subset = df[available].dropna().head(limit)
    rows = subset.astype(object).where(pd.notna(subset), None).to_dict("records")
    return {"variables": available, "count": len(rows), "rows": rows}


def ols_line(db: Session, dataset_id: int, x: str, y: str) -> dict:
    """散点图的 OLS 拟合线：intercept + slope（统计计算保持在引擎侧）。"""
    import numpy as np
    import statsmodels.api as sm

    df = _load_df(db, dataset_id)
    for v in (x, y):
        if v not in df.columns:
            raise ValueError(f"变量不存在: {v}")
    data = df[[x, y]].dropna()
    if len(data) < 2:
        raise ValueError("观测不足，无法拟合 OLS 线")
    X = sm.add_constant(data[x])
    res = sm.OLS(data[y], X).fit()
    return {
        "x": x,
        "y": y,
        "intercept": round(float(res.params["const"]), 4),
        "slope": round(float(res.params[x]), 4),
        "n": int(len(data)),
    }


# ---------- 回归 ----------
def _persist(db: Session, result: dict, name: str) -> int:
    project = dataset_repo.get_or_create_default_project(db)
    model = regression_repo.create_regression_model(
        db,
        project_id=project.id,
        name=name,
        model_type=result["model_type"],
        dependent_variable=result["dependent_variable"],
        independent_variables=result["independent_variables"],
        controls=result["controls"],
        fixed_effects=result.get("effects", []),
        standard_error_type=result.get("standard_error_type", "conventional"),
        cluster_variable=result.get("cluster_variable"),
        entity_variable=result.get("entity_variable"),
        time_variable=result.get("time_variable"),
    )
    regression_repo.create_regression_results(
        db,
        model.id,
        result["coefficients"],
        observations=result.get("observations"),
        r_squared=result.get("r_squared"),
        adjusted_r_squared=result.get("adjusted_r_squared"),
        within_r_squared=result.get("within_r_squared"),
        f_statistic=result.get("f_statistic"),
        entities=result.get("entities"),
    )
    return model.id


def run_ols(
    db: Session,
    *,
    dataset_id: int,
    name: str,
    dependent: str,
    independents: list[str],
    controls: list[str],
    se: str,
    cluster: str | None,
) -> dict:
    result = ols_engine.ols(
        _load_df(db, dataset_id),
        dependent=dependent,
        independents=independents,
        controls=controls,
        se=se,
        cluster=cluster,
    )
    result["name"] = name
    result["model_id"] = _persist(db, result, name)
    return result


def run_fixed_effects(
    db: Session,
    *,
    dataset_id: int,
    name: str,
    dependent: str,
    independents: list[str],
    controls: list[str],
    entity_variable: str,
    time_variable: str,
    effects: list[str],
    cluster: str | None,
) -> dict:
    result = fe_engine.fixed_effects(
        _load_df(db, dataset_id),
        dependent=dependent,
        independents=independents,
        controls=controls,
        entity_col=entity_variable,
        time_col=time_variable,
        effects=effects,
        cluster=cluster,
    )
    result["name"] = name
    result["model_id"] = _persist(db, result, name)
    return result
