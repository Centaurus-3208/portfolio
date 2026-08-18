"""导出服务：把已构建的表格/数据集格式化为 CSV / XLSX / LaTeX / HTML。

关键原则：Export 层只负责格式化，绝不重新计算统计结果。
数字直接来自 table_service 构建的结构化内容，与 Regression Engine 逐位一致。
"""
import csv
import io
import re
from pathlib import Path

import pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Font
from sqlalchemy.orm import Session

from ..engine.reader import read_dataframe
from ..repositories import dataset_repo, table_repo
from . import table_service

KIND = {"descriptive": "descriptive_statistics", "correlation": "correlation", "regression": "regression"}


def slugify(name: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9一-鿿]+", "_", name or "").strip("_").lower()
    return s or "export"


def _var_label(name: str) -> str:
    return "Constant" if name == "const" else name


def _lines_of(content: dict) -> list[list[str]]:
    """把结构化表格内容转成统一的"行"列表（回归表每个变量占系数/SE 两行）。"""
    if content["table_type"] == "regression":
        lines = [["Variable"] + [f"({i + 1})" for i in range(len(content["model_names"]))]]
        for row in content["rows"]:
            lines.append([_var_label(row["variable"])] + [c["coef"] if c else "" for c in row["cells"]])
            lines.append([""] + [c["se"] if c else "" for c in row["cells"]])
        for f in content["footer"]:
            lines.append([f["label"]] + list(f["values"]))
        return lines
    if content["table_type"] == "descriptive":
        header = ["Variable"] + content["columns"]
        lines = [header]
        for row in content["rows"]:
            lines.append([row["variable"]] + [row["cells"].get(c, "") for c in content["columns"]])
        return lines
    # correlation
    lines = [["Variable"] + content["variables"]]
    for row in content["rows"]:
        lines.append([row["variable"]] + list(row["cells"]))
    return lines


# ---------- CSV ----------
def _to_csv(content: dict) -> bytes:
    buf = io.StringIO()
    w = csv.writer(buf)
    for line in _lines_of(content):
        w.writerow(line)
    w.writerow([])
    w.writerow(["Notes: " + content["notes"].replace("\n", " ")])
    return buf.getvalue().encode("utf-8")


# ---------- XLSX ----------
def _to_xlsx(content: dict) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Table"
    lines = _lines_of(content)
    for i, line in enumerate(lines):
        ws.append(line)
        if i == 0:  # 表头加粗
            for cell in ws[1]:
                cell.font = Font(bold=True)
    ws.append([])
    ws.append(["Notes: " + content["notes"].replace("\n", " ")])
    for col in ws.columns:
        ws.column_dimensions[col[0].column_letter].width = 14
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


# ---------- LaTeX ----------
def _latex_escape(s: str) -> str:
    return s.replace("\\", r"\textbackslash ").replace("&", r"\&").replace("%", r"\%").replace("#", r"\#").replace("_", r"\_")


def _to_latex(content: dict, title: str = "") -> str:
    lines = _lines_of(content)
    n_cols = len(lines[0])
    out = [r"\begin{table}[htbp]", r"\centering"]
    if title:
        out.append(rf"\caption{{{_latex_escape(title)}}}")
    out.append(r"\label{tab:export}")
    out.append(r"\begin{tabular}{" + "l" + "c" * (n_cols - 1) + r"}")
    out.append(r"\hline")
    for line in lines:
        out.append(" & ".join(_latex_escape(c) for c in line) + r" \\")
        if line is lines[0]:
            out.append(r"\hline")
    out.append(r"\hline")
    out.append(r"\end{tabular}")
    out.append(rf"\caption*{{\footnotesize {_latex_escape(content['notes'].replace(chr(10), ' '))}}}")
    out.append(r"\end{table}")
    return "\n".join(out) + "\n"


# ---------- HTML ----------
_CSS = """
body { font-family: 'Times New Roman', 'Songti SC', serif; margin: 40px auto; max-width: 800px; color: #000; background: #fff; }
h2 { text-align: center; font-weight: 600; font-size: 16px; }
table { border-collapse: collapse; margin: 0 auto; font-size: 13px; }
th, td { padding: 4px 14px; text-align: center; }
th, td:first-child { text-align: left; }
th { border-top: 1px solid #000; border-bottom: 1px solid #000; font-weight: 600; }
tbody tr:last-child td { border-bottom: 1px solid #000; }
.se { color: #444; }
.notes { margin-top: 16px; font-size: 12px; color: #333; }
"""


def _to_html(content: dict, title: str = "") -> str:
    lines = _lines_of(content)
    rows_html = []
    for i, line in enumerate(lines):
        is_se = content["table_type"] == "regression" and i > 0 and i % 2 == 0 and line[0] == ""
        cls = ' class="se"' if is_se else ""
        tds = "".join(f"<td{cls}>{c}</td>" for c in line)
        tag = "th" if i == 0 else "td"
        if i == 0:
            rows_html.append("<tr>" + "".join(f"<th>{c}</th>" for c in line) + "</tr>")
        else:
            rows_html.append(f"<tr>{tds}</tr>")
    title_html = f"<h2>{title}</h2>" if title else ""
    notes = content["notes"].replace("\n", "<br>")
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>{title or "Export"}</title>
<style>{_CSS}</style></head><body>
{title_html}
<table>{''.join(rows_html)}</table>
<p class="notes">{notes}</p>
</body></html>"""


# ---------- 数据集 ----------
def _dataset_bytes(ds, fmt: str) -> bytes:
    df = read_dataframe(Path(ds.file_path))
    if fmt == "csv":
        return df.to_csv(index=False, encoding="utf-8").encode("utf-8")
    if fmt == "xlsx":
        buf = io.BytesIO()
        df.to_excel(buf, index=False)
        return buf.getvalue()
    raise ValueError(f"不支持的格式: {fmt}")


# ---------- 对外入口 ----------
def export_table(db: Session, table_id: int, fmt: str) -> tuple[bytes, str, str]:
    table = table_repo.get_table(db, table_id)
    if table is None:
        raise ValueError("表格不存在")
    content = table_service.build_saved_table(db, table)
    fmt = fmt.lower()
    kind = KIND.get(table.table_type, table.table_type)
    name = slugify(table.title) if table.title else kind
    filename = f"table_{table.table_number:02d}_{name}.{fmt}"

    if fmt == "csv":
        return _to_csv(content), filename, "text/csv"
    if fmt == "xlsx":
        return _to_xlsx(content), filename, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    if fmt == "latex":
        return _to_latex(content, table.title).encode("utf-8"), filename, "text/plain"
    if fmt == "html":
        return _to_html(content, table.title).encode("utf-8"), filename, "text/html"
    raise ValueError(f"不支持的导出格式: {fmt}（支持 csv / xlsx / latex / html）")


def export_dataset(db: Session, dataset_id: int, fmt: str) -> tuple[bytes, str, str]:
    ds = dataset_repo.get_dataset(db, dataset_id)
    if ds is None:
        raise ValueError("数据集不存在")
    fmt = fmt.lower()
    if fmt not in ("csv", "xlsx"):
        raise ValueError(f"不支持的导出格式: {fmt}（数据集仅支持 csv / xlsx）")
    data = _dataset_bytes(ds, fmt)
    name = slugify(ds.name)
    filename = f"dataset_{ds.id:02d}_{name}.{fmt}"
    mime = "text/csv" if fmt == "csv" else "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    return data, filename, mime
