"""显著性标记与数值格式化。

严格规则：p < 0.01 → ***，p < 0.05 → **，p < 0.10 → *，否则不显示。
"""


def stars(p: float) -> str:
    """按 p 值返回显著性星号。"""
    if p < 0.01:
        return "***"
    if p < 0.05:
        return "**"
    if p < 0.10:
        return "*"
    return ""


def fmt(value: float | None, digits: int = 3) -> str:
    if value is None:
        return ""
    return f"{value:.{digits}f}"
