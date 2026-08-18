"""引擎测试：变量识别 / 缺失 / 重复 / 常量 / 离群 / panel 检测。"""
import pandas as pd
import pytest

from app.engine.demo import build_demo_dataframe
from app.engine.panel import detect_panel
from app.engine.quality import build_quality_report, outlier_report
from app.engine.types import detect_column_types


def test_variable_type_detection():
    df = pd.DataFrame(
        {
            "num": [1.0, 2.0, 3.0, 4.0, 5.0, 6.0],
            "int_col": [1, 2, 3, 4, 5, 6],
            "cat": ["a", "a", "a", "b", "b", "b"],
            "date": pd.to_datetime(
                ["2020-01-01", "2020-01-02", "2020-01-03", "2020-01-04", "2020-01-05", "2020-01-06"]
            ),
            "bool": [True, False, True, False, True, False],
            "text": ["alpha", "beta", "gamma", "delta", "epsilon", "zeta"],
        }
    )
    types = detect_column_types(df)
    assert types["num"] == "numeric"
    assert types["int_col"] == "numeric"
    assert types["cat"] == "categorical"
    assert types["date"] == "datetime"
    assert types["bool"] == "boolean"
    assert types["text"] == "text"


def test_missing_detection():
    df = pd.DataFrame({"a": [1, None, 3], "b": ["x", "y", "z"]})
    report = build_quality_report(df)
    missing_a = next(r for r in report["missing_rows"] if r["variable"] == "a")
    assert missing_a["missing"] == 1
    assert missing_a["missing_pct"] == pytest.approx(33.33, abs=0.01)
    assert report["total_missing"] == 1


def test_duplicate_detection():
    df = pd.DataFrame({"a": [1, 1, 2], "b": ["x", "x", "y"]})
    assert build_quality_report(df)["duplicate_rows"] == 1


def test_constant_variable():
    df = pd.DataFrame({"a": [5, 5, 5], "b": [1, 2, 3]})
    assert build_quality_report(df)["constant_variables"] == ["a"]


def test_outlier_iqr():
    df = pd.DataFrame({"x": [1, 2, 3, 4, 5, 100]})  # 100 是离群
    rows = outlier_report(df)
    assert rows
    assert rows[0]["variable"] == "x"
    assert rows[0]["outliers"] == 1


def test_panel_balanced(panel_csv):
    df = pd.read_csv(panel_csv)
    result = detect_panel(df, "entity", "time")
    assert result["ready"] is True
    assert result["balanced"] is True
    assert result["n_entities"] == 3
    assert result["n_periods"] == 2
    assert result["duplicate_entity_time"] == 0
    assert result["panel_type"] == "Balanced Panel"


def test_panel_unbalanced():
    df = pd.DataFrame({"e": [1, 1, 2], "t": [1, 2, 1]})  # entity2 缺 t=2
    result = detect_panel(df, "e", "t")
    assert result["ready"] is True
    assert result["balanced"] is False
    assert result["panel_type"] == "Unbalanced Panel"


def test_panel_duplicate_entity_time():
    df = pd.DataFrame({"e": [1, 1], "t": [1, 1]})
    result = detect_panel(df, "e", "t")
    assert result["duplicate_entity_time"] == 1


def test_panel_requires_roles():
    df = pd.DataFrame({"a": [1], "b": [2]})
    result = detect_panel(df, None, "b")
    assert result["ready"] is False


def test_demo_dataset_structure():
    df = build_demo_dataframe()
    assert df.shape == (300, 8)
    assert set(df.columns) == {
        "province", "year", "digital", "migration",
        "gdp", "education", "urbanization", "investment",
    }
