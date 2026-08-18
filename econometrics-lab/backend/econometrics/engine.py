"""Econometrics Engine 统一入口。

前端一律不得直接调用 pandas / statsmodels / linearmodels，
统计计算必须通过 service → econometrics 包完成。
"""
from . import correlation, descriptive, diagnostics, fixed_effects, formatting, ols

__all__ = [
    "correlation",
    "descriptive",
    "diagnostics",
    "fixed_effects",
    "formatting",
    "ols",
]
