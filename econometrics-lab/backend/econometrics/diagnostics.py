"""VIF（方差膨胀因子）诊断引擎。"""
import numpy as np
import pandas as pd
import statsmodels.api as sm

HIGH_THRESHOLD = 10.0
POTENTIAL_THRESHOLD = 5.0


def _warning(vif: float) -> str:
    if vif >= HIGH_THRESHOLD:
        return "High multicollinearity"
    if vif >= POTENTIAL_THRESHOLD:
        return "Potential multicollinearity"
    return ""


def vif(df: pd.DataFrame, variables: list[str]) -> list[dict]:
    """对每个变量计算 VIF = 1 / (1 - R²)，R² 来自该变量对其它变量的回归。"""
    available = [v for v in variables if v in df.columns and pd.api.types.is_numeric_dtype(df[v])]
    if len(available) < 2:
        raise ValueError("VIF 至少需要 2 个数值变量")

    data = df[available].dropna()
    if data.empty or len(data) < 3:
        raise ValueError("观测不足，无法计算 VIF")

    results = []
    for var in available:
        if data[var].nunique() <= 1:
            results.append(
                {
                    "variable": var,
                    "vif": None,
                    "warning": "Constant variable（无法计算 VIF）",
                }
            )
            continue
        others = [c for c in available if c != var]
        y = data[var]
        X = sm.add_constant(data[others])
        try:
            r2 = sm.OLS(y, X).fit().rsquared
        except Exception:
            results.append({"variable": var, "vif": None, "warning": "回归失败（可能存在完全共线性）"})
            continue
        denom = 1.0 - r2
        value = float("inf") if denom <= 1e-10 else float(1.0 / denom)
        results.append(
            {
                "variable": var,
                "vif": None if np.isinf(value) else round(value, 2),
                "warning": "Perfect multicollinearity" if np.isinf(value) else _warning(value),
            }
        )

    return results
