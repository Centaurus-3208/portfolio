"""导出系统测试：CSV / XLSX / LaTeX / HTML，数字必须与 Regression Engine 完全一致。"""
import io

from openpyxl import load_workbook


def _setup(client):
    client.post("/api/datasets/demo")
    m = client.post(
        "/api/regression/ols",
        json={
            "dataset_id": 1,
            "name": "Baseline OLS",
            "dependent": "digital",
            "independents": ["migration"],
            "controls": ["gdp", "education"],
            "se": "hc1",
        },
    ).json()
    table = client.post(
        "/api/tables",
        json={
            "name": "Table 1",
            "table_number": 1,
            "title": "Baseline Regression",
            "table_type": "regression",
            "decimals": 3,
            "model_ids": [m["model_id"]],
        },
    ).json()
    return m, table["id"]


def test_export_csv_numbers_match_engine(client):
    m, table_id = _setup(client)
    resp = client.post("/api/export/table", json={"table_id": table_id, "format": "csv"})
    assert resp.status_code == 200
    assert "text/csv" in resp.headers["content-type"]
    assert "table_01_baseline_regression.csv" in resp.headers["content-disposition"]

    text = resp.content.decode("utf-8")
    mig = next(c for c in m["coefficients"] if c["name"] == "migration")
    # 导出中的系数/SE 必须与引擎结果一致（3 位小数 + 星号）
    assert f"{mig['coefficient']:.3f}" in text
    assert f"({mig['std_error']:.3f})" in text
    assert mig["significance"] in text or mig["significance"] == ""
    assert "Controls" in text and "Observations" in text
    assert "Standard errors are reported in parentheses." in text


def test_export_xlsx_numbers_match_engine(client):
    m, table_id = _setup(client)
    resp = client.post("/api/export/table", json={"table_id": table_id, "format": "xlsx"})
    assert resp.status_code == 200
    assert "spreadsheetml" in resp.headers["content-type"]

    wb = load_workbook(io.BytesIO(resp.content))
    ws = wb.active
    cells = [[c.value for c in row] for row in ws.iter_rows()]
    flat = [str(v) for row in cells for v in row if v is not None]

    mig = next(c for c in m["coefficients"] if c["name"] == "migration")
    assert f"{mig['coefficient']:.3f}" in flat
    assert f"({mig['std_error']:.3f})" in flat
    assert cells[0][0] == "Variable"  # 表头清晰
    assert "Observations" in flat


def test_export_latex(client):
    m, table_id = _setup(client)
    resp = client.post("/api/export/table", json={"table_id": table_id, "format": "latex"})
    assert resp.status_code == 200
    tex = resp.content.decode("utf-8")
    assert r"\begin{table}[htbp]" in tex
    assert r"\begin{tabular}" in tex
    assert r"\hline" in tex
    assert r"\caption{Baseline Regression}" in tex
    mig = next(c for c in m["coefficients"] if c["name"] == "migration")
    assert f"{mig['coefficient']:.3f}" in tex
    assert r"\end{table}" in tex


def test_export_html(client):
    m, table_id = _setup(client)
    resp = client.post("/api/export/table", json={"table_id": table_id, "format": "html"})
    assert resp.status_code == 200
    assert "text/html" in resp.headers["content-type"]
    html = resp.content.decode("utf-8")
    assert "<!DOCTYPE html>" in html
    assert "Times New Roman" in html
    assert "<table>" in html
    mig = next(c for c in m["coefficients"] if c["name"] == "migration")
    assert f"{mig['coefficient']:.3f}" in html


def test_export_unsupported_format(client):
    _, table_id = _setup(client)
    resp = client.post("/api/export/table", json={"table_id": table_id, "format": "docx"})
    assert resp.status_code == 400
    assert "不支持" in resp.json()["detail"]


def test_export_descriptive_table_csv(client):
    client.post("/api/datasets/demo")
    table = client.post(
        "/api/tables",
        json={
            "name": "Table 1",
            "table_type": "descriptive",
            "config": {"dataset_id": 1, "variables": ["gdp", "digital"], "stats": ["n", "mean"]},
        },
    ).json()
    resp = client.post("/api/export/table", json={"table_id": table["id"], "format": "csv"})
    assert resp.status_code == 200
    assert "table_01_descriptive_statistics.csv" in resp.headers["content-disposition"]
    text = resp.content.decode("utf-8")
    assert "Variable" in text and "Mean" in text and "gdp" in text


def test_export_dataset_csv(client):
    client.post("/api/datasets/demo")
    resp = client.post("/api/export/dataset", json={"dataset_id": 1, "format": "csv"})
    assert resp.status_code == 200
    text = resp.content.decode("utf-8")
    assert "province" in text and "digital" in text
    assert len(text.strip().splitlines()) == 301  # 表头 + 300 行


def test_export_dataset_xlsx(client):
    client.post("/api/datasets/demo")
    resp = client.post("/api/export/dataset", json={"dataset_id": 1, "format": "xlsx"})
    assert resp.status_code == 200
    wb = load_workbook(io.BytesIO(resp.content))
    ws = wb.active
    assert ws.max_row == 301
    assert "province" in [c.value for c in ws[1]]
