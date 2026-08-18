"""表格服务：从真实回归结果构建论文级回归表 / 描述统计表 / 相关表。"""
from sqlalchemy.orm import Session

from econometrics import correlation as corr_engine
from econometrics import descriptive as desc_engine
from econometrics.formatting import stars

from ..repositories import regression_repo, table_repo
from ..services import econometrics_service


# ---------- 格式化 ----------
def _fmt(value: float | None, decimals: int) -> str:
    if value is None:
        return ""
    return f"{value:.{decimals}f}"


def _cell(coef: float, se: float | None, sig: str, decimals: int) -> dict:
    return {
        "coef": f"{_fmt(coef, decimals)}{sig}",
        "se": f"({_fmt(se, decimals)})" if se is not None else "",
    }


# ---------- 回归表 ----------
def build_regression_table(db: Session, model_ids: list[int], decimals: int = 3) -> dict:
    if not model_ids:
        raise ValueError("请至少选择一个回归模型")
    models = []
    for mid in model_ids:
        m = regression_repo.get_model(db, mid)
        if m is None:
            raise ValueError(f"模型不存在: {mid}")
        models.append(m)

    model_names = [m.name for m in models]

    # 行顺序：按各模型 independent+controls 首次出现顺序，const 放最后
    row_order: list[str] = []
    for m in models:
        for var in m.independent_variables + m.controls:
            if var not in row_order:
                row_order.append(var)
    if "const" not in row_order:
        row_order.append("const")

    # 每模型构建 variable → result 的映射（真实回归结果）
    cells_by_var: dict[str, list[dict | None]] = {v: [] for v in row_order}
    for m in models:
        results = {r.variable: r for r in m.results}
        for var in row_order:
            r = results.get(var)
            cells_by_var[var].append(
                _cell(r.coefficient, r.std_error, r.significance, decimals) if r else None
            )

    rows = [{"variable": var, "cells": cells_by_var[var]} for var in row_order]

    # 底部统计（取自各模型真实 metadata + 结果汇总，取第一个 result 行的模型级统计）
    first_results = {m.id: m.results[0] if m.results else None for m in models}
    footer = [
        {
            "label": "Controls",
            "values": ["Yes" if m.controls else "No" for m in models],
        },
        {
            "label": "Entity FE",
            "values": ["Yes" if "entity" in m.fixed_effects else "No" for m in models],
        },
        {
            "label": "Time FE",
            "values": ["Yes" if "time" in m.fixed_effects else "No" for m in models],
        },
        {
            "label": "SE Type",
            "values": [m.standard_error_type.upper() for m in models],
        },
        {
            "label": "Observations",
            "values": [str(r.observations) if r else "—" for r in first_results.values()],
        },
        {
            "label": "R²",
            "values": [_fmt(r.r_squared, decimals) if r else "—" for r in first_results.values()],
        },
    ]

    return {
        "table_type": "regression",
        "decimals": decimals,
        "model_names": model_names,
        "rows": rows,
        "footer": footer,
        "notes": _regression_notes(models),
    }


def _regression_notes(models) -> str:
    lines = [
        "Standard errors are reported in parentheses.",
        "Significance levels: * p < 0.10, ** p < 0.05, *** p < 0.01.",
    ]
    # 动态 FE 说明（只写真实存在的）
    fe_lines = []
    for m in models:
        if m.fixed_effects:
            kinds = []
            if "entity" in m.fixed_effects:
                kinds.append("entity")
            if "time" in m.fixed_effects:
                kinds.append("time")
            fe_lines.append(f"{m.name} includes {' and '.join(kinds)} fixed effects.")
    if fe_lines:
        lines.append(" ".join(fe_lines))
    return "\n".join(lines)


# ---------- 描述统计表 ----------
def build_descriptive_table(db: Session, dataset_id: int, variables: list[str], stats: list[str] | None, decimals: int = 3) -> dict:
    result = desc_engine.descriptive(econometrics_service._load_df(db, dataset_id), variables, stats)
    stat_labels = {"n": "N", "mean": "Mean", "sd": "SD", "min": "Min", "p25": "P25", "median": "Median", "p75": "P75", "max": "Max"}
    selected = result["selected_stats"]
    rows = []
    for row in result["variables"]:
        cells = {}
        for s in selected:
            v = row.get(s)
            cells[s] = _fmt(v, decimals) if isinstance(v, (int, float)) else "—"
        rows.append({"variable": row["variable"], "n": row["observations"], "cells": cells})
    return {
        "table_type": "descriptive",
        "decimals": decimals,
        "columns": [stat_labels.get(s, s) for s in selected],
        "rows": rows,
        "notes": "Descriptive statistics. N = number of non-missing observations.",
    }


# ---------- 相关表 ----------
def build_correlation_table(db: Session, dataset_id: int, variables: list[str], method: str = "pearson", decimals: int = 3) -> dict:
    result = corr_engine.correlation(econometrics_service._load_df(db, dataset_id), variables, method)
    vars_ = result["variables"]
    matrix = result["matrix"]
    grid = []
    for i, name in enumerate(vars_):
        grid.append(
            {
                "variable": name,
                "cells": [
                    _fmt(matrix[i][j]["coef"], decimals) + matrix[i][j]["significance"] if matrix[i][j] else "—"
                    for j in range(len(vars_))
                ],
            }
        )
    return {
        "table_type": "correlation",
        "method": method,
        "decimals": decimals,
        "variables": vars_,
        "rows": grid,
        "notes": f"Correlation matrix ({method}). Significance levels: * p < 0.10, ** p < 0.05, *** p < 0.01.",
    }


# ---------- 已保存表格内容重建（供 router 与 export 共用） ----------
def build_saved_table(db: Session, table) -> dict:
    """根据已保存表格的类型，用真实数据重建内容。Export 层直接复用，绝不重算。"""
    if table.table_type == "regression":
        ids = [tm.model_id for tm in table.table_models]
        return build_regression_table(db, ids, table.decimals)
    if table.table_type == "descriptive":
        cfg = table.config or {}
        return build_descriptive_table(
            db, cfg["dataset_id"], cfg.get("variables", []), cfg.get("stats"), table.decimals
        )
    if table.table_type == "correlation":
        cfg = table.config or {}
        return build_correlation_table(
            db, cfg["dataset_id"], cfg.get("variables", []), cfg.get("method", "pearson"), table.decimals
        )
    raise ValueError(f"未知的表格类型: {table.table_type}")
