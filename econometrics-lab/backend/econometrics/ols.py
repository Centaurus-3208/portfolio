"""OLS 回归引擎（statsmodels）。

支持标准误类型：conventional / hc1 / hc3 / clustered。
返回结构化结果；统计计算失败时抛出带清晰信息的 ValueError。
"""
import numpy as np
import pandas as pd
import statsmodels.api as sm

from .formatting import stars

VALID_SE = {"conventional", "hc1", "hc3", "clustered"}


def ols(
    df: pd.DataFrame,
    *,
    dependent: str,
    independents: list[str],
    controls: list[str] | None = None,
    se: str = "conventional",
    cluster: str | None = None,
) -> dict:
    if se not in VALID_SE:
        raise ValueError(f"不支持的标准误类型: {se}")
    for v in [dependent] + (independents or []) + (controls or []):
        if v not in df.columns:
            raise ValueError(f"变量不存在: {v}")

    if se == "clustered" and (not cluster or cluster not in df.columns):
        raise ValueError("Clustered 标准误需要提供有效的 Cluster 变量")

    all_x = (independents or []) + (controls or [])
    if not all_x:
        raise ValueError("至少需要 1 个自变量")
    if len(set(all_x)) != len(all_x):
        raise ValueError("自变量列表存在重复，请检查")

    data = df[[dependent, *all_x, *( [cluster] if cluster else [] )]].dropna()
    n_original = len(df)
    n_dropped = n_original - len(data)
    if len(data) < 2:
        raise ValueError("观测不足：删除缺失值后不足 2 行")

    for v in [dependent, *all_x]:
        if not pd.api.types.is_numeric_dtype(data[v]):
            raise ValueError(f"变量必须是数值类型: {v}")

    X = sm.add_constant(data[all_x])
    y = data[dependent]

    # 完全共线性：设计矩阵不满秩时 statsmodels 不抛错，而是静默拆分系数
    if np.linalg.matrix_rank(X.values) < X.shape[1]:
        raise ValueError("所选变量存在完全共线性（设计矩阵不满秩）。请移除一个或多个变量后重试。")

    try:
        model = sm.OLS(y, X)
        if se == "hc1":
            result = model.fit(cov_type="HC1")
        elif se == "hc3":
            result = model.fit(cov_type="HC3")
        elif se == "clustered":
            result = model.fit(cov_type="cluster", cov_kwds={"groups": data[cluster]})
        else:
            result = model.fit()
    except Exception as exc:
        raise ValueError(_friendly_error(exc)) from exc

    conf = result.conf_int()
    coefficients = []
    for name in result.params.index:
        p = float(result.pvalues[name])
        coefficients.append(
            {
                "name": str(name),
                "coefficient": round(float(result.params[name]), 4),
                "std_error": round(float(result.bse[name]), 4),
                "t_stat": round(float(result.tvalues[name]), 4),
                "p_value": round(p, 4),
                "ci_lower": round(float(conf.loc[name, 0]), 4),
                "ci_upper": round(float(conf.loc[name, 1]), 4),
                "significance": stars(p),
            }
        )

    return {
        "model_type": "ols",
        "dependent_variable": dependent,
        "independent_variables": independents,
        "controls": controls or [],
        "standard_error_type": se,
        "cluster_variable": cluster,
        "observations": int(result.nobs),
        "n_dropped": n_dropped,
        "r_squared": round(float(result.rsquared), 4),
        "adjusted_r_squared": round(float(result.rsquared_adj), 4),
        "f_statistic": round(float(result.fvalue), 4),
        "f_p_value": round(float(result.f_pvalue), 4),
        "coefficients": coefficients,
    }


def _friendly_error(exc: Exception) -> str:
    """把 statsmodels 的底层异常转成用户可读的错误。"""
    msg = str(exc)
    lowered = msg.lower()
    if "singular matrix" in lowered or "linarg" in lowered:
        return "所选变量存在完全共线性（奇异矩阵）。请移除一个或多个变量后重试。"
    if "perfectly collinear" in lowered or "constant" in lowered and "no valid" in lowered:
        return "所选变量存在完全共线性。请移除一个或多个变量后重试。"
    return f"回归失败：{msg[:200]}"
