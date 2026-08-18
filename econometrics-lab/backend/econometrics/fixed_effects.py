"""Fixed Effects 回归引擎（linearmodels.PanelOLS）。

支持 Entity FE / Time FE / Two-way FE，以及按 Entity / Time / 其他列聚类标准误。
"""
import numpy as np
import pandas as pd
import statsmodels.api as sm
from linearmodels.panel import PanelOLS

from .formatting import stars

VALID_EFFECTS = {"entity", "time"}


def fixed_effects(
    df: pd.DataFrame,
    *,
    dependent: str,
    independents: list[str],
    controls: list[str] | None = None,
    entity_col: str,
    time_col: str,
    effects: list[str],
    cluster: str | None = None,
) -> dict:
    if not entity_col or not time_col:
        raise ValueError("Fixed Effects 回归需要设置 Entity ID 和 Time 变量")
    if entity_col not in df.columns or time_col not in df.columns:
        raise ValueError(f"Entity/Time 变量不存在: {entity_col}, {time_col}")
    if not effects or not set(effects).issubset(VALID_EFFECTS):
        raise ValueError("effects 必须包含 entity 和/或 time")

    all_x = (independents or []) + (controls or [])
    if not all_x:
        raise ValueError("至少需要 1 个自变量")

    cols = [dependent, *all_x, entity_col, time_col]
    if cluster and cluster not in cols:
        cols.append(cluster)
    data = df[cols].dropna()
    if len(data) < 2:
        raise ValueError("观测不足：删除缺失值后不足 2 行")

    for v in [dependent, *all_x]:
        if not pd.api.types.is_numeric_dtype(data[v]):
            raise ValueError(f"变量必须是数值类型: {v}")

    if data.duplicated(subset=[entity_col, time_col]).any():
        raise ValueError(
            "存在重复的 entity-time 观测，面板索引无效。请检查数据是否包含重复键。"
        )

    data = data.set_index([entity_col, time_col])
    X = sm.add_constant(data[all_x])
    y = data[dependent]

    if np.linalg.matrix_rank(X.values) < X.shape[1]:
        raise ValueError("所选变量存在完全共线性（设计矩阵不满秩）。请移除一个或多个变量后重试。")

    mod = PanelOLS(
        y,
        X,
        entity_effects=("entity" in effects),
        time_effects=("time" in effects),
    )

    try:
        if cluster:
            if cluster == entity_col:
                res = mod.fit(cov_type="clustered", cluster_entity=True)
            elif cluster == time_col:
                res = mod.fit(cov_type="clustered", cluster_time=True)
            elif cluster in data.columns:
                res = mod.fit(cov_type="clustered", clusters=data[[cluster]])
            else:
                raise ValueError("Cluster 变量不在数据中")
        else:
            res = mod.fit(cov_type="unadjusted")
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError(_friendly_error(exc)) from exc

    conf = res.conf_int()  # 列名为 ['lower', 'upper']
    coefficients = []
    for name in res.params.index:
        p = float(res.pvalues[name])
        coefficients.append(
            {
                "name": str(name),
                "coefficient": round(float(res.params[name]), 4),
                "std_error": round(float(res.std_errors[name]), 4),
                "t_stat": round(float(res.tstats[name]), 4),
                "p_value": round(p, 4),
                "ci_lower": round(float(conf.loc[name, "lower"]), 4),
                "ci_upper": round(float(conf.loc[name, "upper"]), 4),
                "significance": stars(p),
            }
        )

    entity_info = getattr(res, "entity_info", None)
    entities = int(entity_info.total) if entity_info is not None else 0

    return {
        "model_type": "fixed_effects",
        "dependent_variable": dependent,
        "independent_variables": independents,
        "controls": controls or [],
        "entity_variable": entity_col,
        "time_variable": time_col,
        "effects": sorted(set(effects)),
        "cluster_variable": cluster,
        "observations": int(res.nobs),
        "entities": entities,
        "r_squared": round(float(res.rsquared), 4),
        "within_r_squared": round(float(res.rsquared_within), 4),
        "coefficients": coefficients,
    }


def _friendly_error(exc: Exception) -> str:
    msg = str(exc)
    lowered = msg.lower()
    if "singular" in lowered or "linarg" in lowered:
        return "所选变量存在完全共线性（奇异矩阵）。请移除一个或多个变量后重试。"
    if "perfectly collinear" in lowered:
        return "所选变量存在完全共线性。请移除一个或多个变量后重试。"
    if "multindex" in lowered or "index" in lowered:
        return "面板索引无效。请检查 Entity ID 与 Time 变量。"
    return f"回归失败：{msg[:200]}"
