"""文件读取引擎：把 CSV / XLSX / XLS / DTA 读成 DataFrame。

所有统计计算都从这里开始，前端不直接触碰 pandas。
"""
from pathlib import Path

import pandas as pd

SUPPORTED_EXTENSIONS = {".csv", ".xlsx", ".xls", ".dta"}


def read_dataframe(path: Path) -> pd.DataFrame:
    """按扩展名读取数据文件，返回 DataFrame。"""
    suffix = path.suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"不支持的文件类型: {suffix}（仅支持 CSV / XLSX / XLS / DTA）")
    if suffix == ".csv":
        return _read_csv(path)
    if suffix == ".dta":
        return pd.read_stata(path)
    return pd.read_excel(path)  # .xlsx 用 openpyxl，.xls 用 xlrd


def _read_csv(path: Path) -> pd.DataFrame:
    """CSV 按编码逐个尝试（中文数据常见 GBK）。"""
    last_error: Exception | None = None
    for enc in ("utf-8-sig", "utf-8", "gbk"):
        try:
            return pd.read_csv(path, encoding=enc)
        except UnicodeDecodeError as exc:
            last_error = exc
    # 最后兜底：latin-1 不会报错
    if last_error is not None:
        return pd.read_csv(path, encoding="latin-1")
    return pd.read_csv(path, encoding="latin-1")
