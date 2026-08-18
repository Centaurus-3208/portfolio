"""相关分析引擎：Pearson / Spearman，输出系数 + p 值 + 显著性星号。"""
import numpy as np
import pandas as pd
from scipy import stats

from .formatting import stars

METHODS = {"pearson": stats.pearsonr, "spearman": stats.spearmanr}


def correlation(df: pd.DataFrame, variables: list[str], method: str = "pearson") -> dict:
    if method not in METHODS:
        raise ValueError(f"不支持的相关方法: {method}（支持 pearson / spearman）")

    available = [v for v in variables if v in df.columns and pd.api.types.is_numeric_dtype(df[v])]
    if len(available) < 2:
        raise ValueError("相关分析至少需要 2 个数值变量")

    func = METHODS[method]
    n = len(available)
    matrix = [[None] * n for _ in range(n)]
    for i, a in enumerate(available):
        matrix[i][i] = {"coef": 1.0, "p_value": 0.0, "significance": "***"}
        for j in range(i + 1, n):
            b = available[j]
            pair = df[[a, b]].dropna()
            if len(pair) < 3:
                matrix[i][j] = matrix[j][i] = None
                continue
            coef, p = func(pair[a], pair[b])
            matrix[i][j] = matrix[j][i] = {
                "coef": round(float(coef), 4),
                "p_value": round(float(p), 4),
                "significance": stars(float(p)),
            }

    return {"method": method, "variables": available, "matrix": matrix}
