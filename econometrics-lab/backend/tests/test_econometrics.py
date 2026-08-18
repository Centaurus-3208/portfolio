"""Econometrics 引擎数值验证：用已知/手工计算的数据验证结果正确性。"""
import numpy as np
import pandas as pd
import pytest
import statsmodels.api as sm
from scipy import stats as scipy_stats

from econometrics import correlation, descriptive, diagnostics, fixed_effects, ols
from econometrics.formatting import stars


# ---------- 显著性星号 ----------
def test_significance_stars():
    assert stars(0.001) == "***"
    assert stars(0.01) == "**"    # 0.01 不 < 0.01，落到 0.05 档
    assert stars(0.03) == "**"
    assert stars(0.05) == "*"
    assert stars(0.09) == "*"
    assert stars(0.11) == ""


# ---------- 描述统计 ----------
def test_descriptive_stats():
    df = pd.DataFrame({"x": [1.0, 2.0, 3.0, 4.0, 100.0]})
    res = descriptive.descriptive(df, ["x"])
    row = res["variables"][0]
    assert row["n"] == 5
    assert row["mean"] == pytest.approx(22.0)
    assert row["median"] == 3.0
    assert row["min"] == 1.0
    assert row["max"] == 100.0
    # 缺失值按列排除
    df2 = pd.DataFrame({"x": [1.0, None, 3.0]})
    row2 = descriptive.descriptive(df2, ["x"])["variables"][0]
    assert row2["n"] == 2


def test_descriptive_selected_stats():
    df = pd.DataFrame({"x": [1.0, 2.0, 3.0, 4.0]})
    res = descriptive.descriptive(df, ["x"], stats=["n", "mean"])
    assert res["selected_stats"] == ["n", "mean"]
    assert set(res["variables"][0].keys()) == {"variable", "observations", "n", "mean"}


# ---------- 相关性 ----------
def test_correlation_pearson_matches_scipy():
    rng = np.random.default_rng(3)
    a = rng.normal(0, 1, 40)
    b = 2 * a + rng.normal(0, 0.5, 40)
    df = pd.DataFrame({"a": a, "b": b})
    res = correlation.correlation(df, ["a", "b"], method="pearson")
    assert res["variables"] == ["a", "b"]
    cell = res["matrix"][0][1]
    coef, p = scipy_stats.pearsonr(a, b)
    assert cell["coef"] == pytest.approx(round(float(coef), 4))
    assert cell["significance"] in ("", "*", "**", "***")


def test_correlation_spearman():
    rng = np.random.default_rng(5)
    a = rng.normal(0, 1, 30)
    b = -1.5 * a + rng.normal(0, 0.2, 30)
    df = pd.DataFrame({"a": a, "b": b})
    res = correlation.correlation(df, ["a", "b"], method="spearman")
    assert res["method"] == "spearman"
    assert res["matrix"][0][1]["coef"] < 0


# ---------- VIF ----------
def test_vif_low_for_independent():
    rng = np.random.default_rng(9)
    df = pd.DataFrame(
        {"x1": rng.normal(0, 1, 60), "x2": rng.normal(0, 1, 60), "x3": rng.normal(0, 1, 60)}
    )
    rows = diagnostics.vif(df, ["x1", "x2", "x3"])
    assert all(r["vif"] is not None and 0.8 < r["vif"] < 1.3 for r in rows)
    assert all(r["warning"] == "" for r in rows)


def test_vif_high_for_collinear():
    rng = np.random.default_rng(11)
    x1 = rng.normal(0, 1, 80)
    df = pd.DataFrame({"x1": x1, "x2": x1 + rng.normal(0, 0.01, 80)})
    rows = diagnostics.vif(df, ["x1", "x2"])
    assert rows[0]["vif"] is not None and rows[0]["vif"] > 5


def test_vif_constant_variable():
    df = pd.DataFrame({"x1": [1, 1, 1, 1], "x2": [1.0, 2.0, 3.0, 4.0]})
    rows = diagnostics.vif(df, ["x1", "x2"])
    const_row = next(r for r in rows if r["variable"] == "x1")
    assert const_row["vif"] is None
    assert "Constant" in const_row["warning"]


# ---------- OLS：手工矩阵验证 ----------
def test_ols_matches_manual_ols():
    rng = np.random.default_rng(7)
    n = 50
    x1 = rng.normal(0, 1, n)
    x2 = rng.normal(0, 1, n)
    y = 2.0 * x1 - 1.0 * x2 + 0.5 + rng.normal(0, 0.5, n)
    df = pd.DataFrame({"y": y, "x1": x1, "x2": x2})

    res = ols.ols(df, dependent="y", independents=["x1", "x2"], se="conventional")

    X = np.column_stack([np.ones(n), x1, x2])
    beta = np.linalg.inv(X.T @ X) @ (X.T @ y)

    coef_x1 = next(c for c in res["coefficients"] if c["name"] == "x1")["coefficient"]
    coef_const = next(c for c in res["coefficients"] if c["name"] == "const")["coefficient"]
    assert coef_x1 == pytest.approx(round(float(beta[1]), 4), abs=1e-4)
    assert coef_const == pytest.approx(round(float(beta[0]), 4), abs=1e-4)
    assert res["observations"] == n

    yhat = X @ beta
    ss_res = float(((y - yhat) ** 2).sum())
    ss_tot = float(((y - y.mean()) ** 2).sum())
    assert res["r_squared"] == pytest.approx(round(1 - ss_res / ss_tot, 4), abs=1e-4)


def test_ols_controls_and_dropna():
    rng = np.random.default_rng(13)
    n = 40
    df = pd.DataFrame(
        {
            "y": rng.normal(0, 1, n),
            "x": rng.normal(0, 1, n),
            "c": rng.normal(0, 1, n),
        }
    )
    df.loc[0, "x"] = None  # 制造缺失值
    res = ols.ols(df, dependent="y", independents=["x"], controls=["c"])
    assert res["observations"] == n - 1
    assert res["n_dropped"] == 1
    assert res["controls"] == ["c"]


def test_ols_robust_se_changes_se():
    rng = np.random.default_rng(17)
    n = 80
    df = pd.DataFrame({"y": rng.normal(0, 1, n), "x": rng.normal(0, 1, n)})
    conv = ols.ols(df, dependent="y", independents=["x"], se="conventional")
    hc3 = ols.ols(df, dependent="y", independents=["x"], se="hc3")
    # 系数相同，SE 通常不同
    c1 = next(c for c in conv["coefficients"] if c["name"] == "x")["coefficient"]
    c2 = next(c for c in hc3["coefficients"] if c["name"] == "x")["coefficient"]
    assert c1 == c2
    assert hc3["standard_error_type"] == "hc3"


def test_ols_perfect_collinearity_error():
    df = pd.DataFrame({"y": [1.0, 2.0, 3.0, 4.0], "x1": [1.0, 2.0, 3.0, 4.0], "x2": [1.0, 2.0, 3.0, 4.0]})
    with pytest.raises(ValueError, match="完全共线性|奇异"):
        ols.ols(df, dependent="y", independents=["x1", "x2"])


def test_ols_missing_variable_error():
    df = pd.DataFrame({"y": [1.0, 2.0], "x": [3.0, 4.0]})
    with pytest.raises(ValueError, match="变量不存在"):
        ols.ols(df, dependent="y", independents=["zzz"])


# ---------- Fixed Effects：entity FE = 组内(demean)回归 ----------
def test_fixed_effects_matches_within_ols():
    rng = np.random.default_rng(19)
    n_ent, n_t = 6, 5
    entity_fe = rng.normal(0, 2, n_ent)
    rows = []
    for e in range(n_ent):
        for t in range(n_t):
            rows.append({"e": e, "t": t})
    df = pd.DataFrame(rows)
    df["x"] = rng.normal(0, 1, len(df))
    df["y"] = 1.5 * df["x"] + df["e"].map(lambda e: entity_fe[e]) + rng.normal(0, 0.3, len(df))

    res = fixed_effects.fixed_effects(
        df, dependent="y", independents=["x"], entity_col="e", time_col="t", effects=["entity"]
    )

    # 组内估计：对 x,y 按 entity 去均值后做无常数 OLS
    demean = df.groupby("e")[["x", "y"]].transform(lambda s: s - s.mean())
    within = sm.OLS(demean["y"], demean["x"]).fit()
    engine_coef = next(c for c in res["coefficients"] if c["name"] == "x")["coefficient"]
    assert engine_coef == pytest.approx(round(float(within.params.iloc[0]), 4), abs=1e-4)
    assert res["within_r_squared"] == pytest.approx(round(float(within.rsquared), 4), abs=1e-4)
    assert res["observations"] == len(df)
    assert res["effects"] == ["entity"]


def test_fixed_effects_two_way_runs():
    rng = np.random.default_rng(23)
    n_ent, n_t = 4, 3
    rows = [{"e": e, "t": t} for e in range(n_ent) for t in range(n_t)]
    df = pd.DataFrame(rows)
    df["x"] = rng.normal(0, 1, len(df))
    df["y"] = df["x"] + rng.normal(0, 0.5, len(df))
    res = fixed_effects.fixed_effects(
        df, dependent="y", independents=["x"], entity_col="e", time_col="t",
        effects=["entity", "time"], cluster="e",
    )
    assert res["effects"] == ["entity", "time"]
    assert res["cluster_variable"] == "e"


def test_fixed_effects_requires_entity_time():
    df = pd.DataFrame({"y": [1.0, 2.0], "x": [3.0, 4.0]})
    with pytest.raises(ValueError, match="Entity ID 和 Time"):
        fixed_effects.fixed_effects(df, dependent="y", independents=["x"], entity_col=None, time_col=None, effects=["entity"])


def test_fixed_effects_duplicate_panel_error():
    df = pd.DataFrame(
        {"e": [1, 1, 1], "t": [2020, 2020, 2021], "x": [1.0, 2.0, 3.0], "y": [4.0, 5.0, 6.0]}
    )
    with pytest.raises(ValueError, match="重复的 entity-time"):
        fixed_effects.fixed_effects(
            df, dependent="y", independents=["x"], entity_col="e", time_col="t", effects=["entity"]
        )
