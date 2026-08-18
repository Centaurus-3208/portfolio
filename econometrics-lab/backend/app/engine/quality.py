"""数据质量引擎：缺失值 / 重复行 / 常量变量 / IQR 离群检测（只检测不删除）。"""
import pandas as pd

from .types import detect_column_types


def missing_report(df: pd.DataFrame) -> list[dict]:
    total = len(df)
    rows = []
    for col in df.columns:
        miss = int(df[col].isna().sum())
        rows.append(
            {
                "variable": col,
                "missing": miss,
                "missing_pct": round(miss / total * 100, 2) if total else 0,
            }
        )
    return rows


def duplicate_rows(df: pd.DataFrame) -> int:
    return int(df.duplicated().sum())


def constant_variables(df: pd.DataFrame) -> list[str]:
    return [col for col in df.columns if df[col].nunique(dropna=True) <= 1]


def outlier_report(df: pd.DataFrame) -> list[dict]:
    """IQR 离群检测：Q1 - 1.5×IQR 与 Q3 + 1.5×IQR 之外的值，只统计不删除。"""
    rows = []
    for col in df.columns:
        s = df[col]
        if not pd.api.types.is_numeric_dtype(s) or s.notna().sum() < 4:
            continue
        q1 = s.quantile(0.25)
        q3 = s.quantile(0.75)
        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr
        n_out = int(((s < lower) | (s > upper)).sum())
        if n_out > 0:
            rows.append(
                {
                    "variable": col,
                    "outliers": n_out,
                    "lower_bound": round(float(lower), 4),
                    "upper_bound": round(float(upper), 4),
                }
            )
    return rows


def build_quality_report(df: pd.DataFrame) -> dict:
    """汇总质量报告。"""
    missing_rows = missing_report(df)
    return {
        "observations": len(df),
        "variables": len(df.columns),
        "missing_rows": missing_rows,
        "total_missing": sum(r["missing"] for r in missing_rows),
        "duplicate_rows": duplicate_rows(df),
        "constant_variables": constant_variables(df),
        "outliers": outlier_report(df),
        "types": detect_column_types(df),
    }
