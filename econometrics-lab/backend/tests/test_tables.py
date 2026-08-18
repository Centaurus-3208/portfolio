"""表格构建与图形数据的后端测试（全部使用真实回归结果，禁止硬编码）。"""
import pytest


def _load_demo(client):
    client.post("/api/datasets/demo")
    return 1


def _run_ols(client, name, independents, controls=None):
    body = {
        "dataset_id": 1,
        "name": name,
        "dependent": "digital",
        "independents": independents,
        "controls": controls or [],
        "se": "hc1",
    }
    resp = client.post("/api/regression/ols", json=body)
    assert resp.status_code == 200
    return resp.json()


def test_regression_table_uses_real_results(client):
    _load_demo(client)
    m1 = _run_ols(client, "M1", ["migration"])
    m2 = _run_ols(client, "M2", ["migration"], ["gdp", "education"])

    resp = client.post(
        "/api/tables/regression/preview",
        json={"model_ids": [m1["model_id"], m2["model_id"]]},
    )
    assert resp.status_code == 200
    table = resp.json()

    assert table["table_type"] == "regression"
    assert table["model_names"] == ["M1", "M2"]
    # 行包含 migration/const，且 M1 不含 controls 变量
    row_names = [r["variable"] for r in table["rows"]]
    assert "migration" in row_names
    assert "const" in row_names
    assert "gdp" in row_names  # M2 有 gdp 控制变量

    # 单元格必须等于真实回归结果（从 m1 捕获）
    m1_mig = next(c for c in m1["coefficients"] if c["name"] == "migration")
    mig_row = next(r for r in table["rows"] if r["variable"] == "migration")
    cell_m1 = mig_row["cells"][0]
    assert float(cell_m1["coef"].rstrip("*")) == pytest.approx(round(m1_mig["coefficient"], 3))
    assert cell_m1["se"] == f"({m1_mig['std_error']:.3f})"
    assert cell_m1["coef"].endswith(m1_mig["significance"])

    # M1 没有 gdp → M1 的 gdp 单元格为空
    gdp_row = next(r for r in table["rows"] if r["variable"] == "gdp")
    assert gdp_row["cells"][0] is None
    assert gdp_row["cells"][1] is not None

    # footer 真实
    footer = {f["label"]: f["values"] for f in table["footer"]}
    assert footer["Controls"] == ["No", "Yes"]
    assert footer["Observations"] == ["300", "300"]
    assert footer["SE Type"] == ["HC1", "HC1"]
    assert footer["R²"][0] == f"{m1['r_squared']:.3f}"

    # notes 动态且真实
    assert "Standard errors are reported in parentheses." in table["notes"]
    assert "Significance levels" in table["notes"]


def test_regression_table_fixed_effects_notes(client):
    _load_demo(client)
    fe = client.post(
        "/api/regression/fixed-effects",
        json={
            "dataset_id": 1,
            "name": "FE",
            "dependent": "digital",
            "independents": ["migration"],
            "entity_variable": "province",
            "time_variable": "year",
            "effects": ["entity"],
        },
    ).json()
    resp = client.post("/api/tables/regression/preview", json={"model_ids": [fe["model_id"]]})
    table = resp.json()
    footer = {f["label"]: f["values"] for f in table["footer"]}
    assert footer["Entity FE"] == ["Yes"]
    assert footer["Time FE"] == ["No"]
    assert "FE includes entity fixed effects." in table["notes"]


def test_descriptive_table_preview(client):
    _load_demo(client)
    resp = client.post(
        "/api/tables/descriptive/preview",
        json={"dataset_id": 1, "variables": ["gdp", "digital"], "stats": ["n", "mean", "sd"]},
    )
    assert resp.status_code == 200
    table = resp.json()
    assert table["table_type"] == "descriptive"
    assert table["columns"] == ["N", "Mean", "SD"]
    assert table["rows"][0]["variable"] == "gdp"
    assert table["rows"][0]["n"] == 300
    assert float(table["rows"][0]["cells"]["mean"]) > 0


def test_correlation_table_preview(client):
    _load_demo(client)
    resp = client.post(
        "/api/tables/correlation/preview",
        json={"dataset_id": 1, "variables": ["gdp", "digital", "migration"], "method": "pearson"},
    )
    assert resp.status_code == 200
    table = resp.json()
    assert table["table_type"] == "correlation"
    assert table["variables"] == ["gdp", "digital", "migration"]
    assert len(table["rows"]) == 3
    # 对角为 1.000***
    assert table["rows"][0]["cells"][0].startswith("1.000")
    assert table["rows"][0]["cells"][0].endswith("***")


def test_save_get_update_delete_table(client):
    _load_demo(client)
    m1 = _run_ols(client, "M1", ["migration"])
    m2 = _run_ols(client, "M2", ["migration"], ["gdp"])

    # 保存回归表
    resp = client.post(
        "/api/tables",
        json={
            "name": "Table 1",
            "table_number": 1,
            "title": "Baseline Regression",
            "table_type": "regression",
            "decimals": 3,
            "model_ids": [m1["model_id"], m2["model_id"]],
        },
    )
    assert resp.status_code == 200
    table_id = resp.json()["id"]

    # 列表
    tables = client.get("/api/tables").json()
    assert len(tables) == 1
    assert tables[0]["name"] == "Table 1"

    # 详情（内容重建，吃真实数据）
    detail = client.get(f"/api/tables/{table_id}").json()
    assert detail["title"] == "Baseline Regression"
    assert detail["content"]["model_names"] == ["M1", "M2"]
    assert len(detail["content"]["rows"]) >= 2

    # 更新：重命名 + 调整小数位
    resp = client.put(f"/api/tables/{table_id}", json={"name": "Table X", "decimals": 2})
    assert resp.status_code == 200
    detail2 = client.get(f"/api/tables/{table_id}").json()
    assert detail2["name"] == "Table X"
    assert detail2["decimals"] == 2

    # 重排模型
    resp = client.put(f"/api/tables/{table_id}", json={"model_ids": [m2["model_id"], m1["model_id"]]})
    detail3 = client.get(f"/api/tables/{table_id}").json()
    assert detail3["content"]["model_names"] == ["M2", "M1"]

    # 删除
    resp = client.delete(f"/api/tables/{table_id}")
    assert resp.status_code == 200
    assert client.get("/api/tables").json() == []


def test_save_descriptive_table(client):
    _load_demo(client)
    resp = client.post(
        "/api/tables",
        json={
            "name": "Table 1",
            "table_number": 1,
            "title": "Descriptive Statistics",
            "table_type": "descriptive",
            "config": {"dataset_id": 1, "variables": ["gdp", "digital"], "stats": ["n", "mean"]},
        },
    )
    assert resp.status_code == 200
    table_id = resp.json()["id"]
    detail = client.get(f"/api/tables/{table_id}").json()
    assert detail["content"]["table_type"] == "descriptive"
    assert detail["content"]["columns"] == ["N", "Mean"]


def test_figure_data(client):
    _load_demo(client)
    resp = client.post(
        "/api/figures/data",
        json={"dataset_id": 1, "variables": ["gdp", "digital"], "limit": 100},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["variables"] == ["gdp", "digital"]
    assert data["count"] == 100
    assert "gdp" in data["rows"][0]


def test_coefficient_plot_data_available(client):
    """Coefficient Plot 数据来自真实模型结果（含 CI），验证其字段完备。"""
    _load_demo(client)
    m = _run_ols(client, "M1", ["migration", "gdp"])
    for c in m["coefficients"]:
        if c["name"] == "const":
            continue
        assert c["ci_lower"] is not None
        assert c["ci_upper"] is not None
        assert c["significance"] in ("", "*", "**", "***")
        assert c["ci_lower"] <= c["coefficient"] <= c["ci_upper"]
