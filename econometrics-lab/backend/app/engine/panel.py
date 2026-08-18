"""面板数据检测引擎：根据 Entity ID 与 Time 变量识别 panel 结构。"""
import pandas as pd


def detect_panel(df: pd.DataFrame, entity_col: str | None, time_col: str | None) -> dict:
    """检测是否构成面板数据，返回结构化结果。"""
    if not entity_col or not time_col:
        return {"ready": False, "message": "请先在变量字典中设置 Entity ID 与 Time 变量"}

    missing = [c for c in (entity_col, time_col) if c not in df.columns]
    if missing:
        return {"ready": False, "error": f"变量不存在: {', '.join(missing)}"}

    n_entities = int(df[entity_col].nunique())
    n_periods = int(df[time_col].nunique())
    duplicate_entity_time = int(df.duplicated(subset=[entity_col, time_col]).sum())

    # balanced：每个 entity 都覆盖全部 time 期数
    per_entity = df.groupby(entity_col)[time_col].nunique()
    balanced = bool((per_entity == n_periods).all())

    return {
        "ready": True,
        "entity_variable": entity_col,
        "time_variable": time_col,
        "n_entities": n_entities,
        "n_periods": n_periods,
        "duplicate_entity_time": duplicate_entity_time,
        "balanced": balanced,
        "structure": f"{n_entities} entities × {n_periods} periods",
        "panel_type": "Balanced Panel" if balanced else "Unbalanced Panel",
    }
