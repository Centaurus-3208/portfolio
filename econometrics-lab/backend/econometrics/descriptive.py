"""描述统计引擎：N / Mean / SD / Min / P25 / Median / P75 / Max。"""
from typing import Any

import numpy as np
import pandas as pd

ALL_STATS = ["n", "mean", "sd", "min", "p25", "median", "p75", "max"]

_STAT_FNS: dict[str, Any] = {
    "n": lambda s: int(s.count()),
    "mean": lambda s: float(s.mean()),
    "sd": lambda s: float(s.std(ddof=1)),
    "min": lambda s: float(s.min()),
    "p25": lambda s: float(s.quantile(0.25)),
    "median": lambda s: float(s.median()),
    "p75": lambda s: float(s.quantile(0.75)),
    "max": lambda s: float(s.max()),
}


def descriptive(df: pd.DataFrame, variables: list[str], stats: list[str] | None = None) -> dict:
    """对指定的数值变量计算描述统计。缺失值按列排除。"""
    selected = [s for s in (stats or ALL_STATS) if s in _STAT_FNS]
    available = [v for v in variables if v in df.columns and pd.api.types.is_numeric_dtype(df[v])]

    rows = []
    for var in available:
        series = df[var].dropna()
        if series.empty:
            continue
        row: dict[str, Any] = {"variable": var, "observations": int(series.count())}
        for stat in selected:
            try:
                row[stat] = _STAT_FNS[stat](series)
            except Exception:
                row[stat] = None
        rows.append(row)

    return {
        "variables": rows,
        "selected_stats": selected,
        "n_variables": len(rows),
    }
