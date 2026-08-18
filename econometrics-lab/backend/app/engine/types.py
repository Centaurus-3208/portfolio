"""变量类型识别引擎。"""
import pandas as pd

# 类型取值：numeric / categorical / datetime / boolean / text
CATEGORICAL_RATIO_THRESHOLD = 0.5


def detect_column_type(series: pd.Series) -> str:
    """判断单列的变量类型。"""
    if pd.api.types.is_bool_dtype(series):
        return "boolean"
    if pd.api.types.is_datetime64_any_dtype(series):
        return "datetime"
    if pd.api.types.is_numeric_dtype(series):
        return "numeric"

    non_null = series.dropna()
    total = len(non_null)
    if total == 0:
        return "text"
    if non_null.nunique() / total < CATEGORICAL_RATIO_THRESHOLD:
        return "categorical"
    return "text"


def detect_column_types(df: pd.DataFrame) -> dict[str, str]:
    """返回 {列名: 类型}。"""
    return {col: detect_column_type(df[col]) for col in df.columns}
