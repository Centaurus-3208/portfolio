"""Phase 13-14 QA 测试：可复现性（同配置二次结果一致）+ 错误处理。"""
import pandas as pd

from tests.conftest import make_file_bytes


def _upload(client, df, filename="d.csv"):
    resp = client.post("/api/datasets/upload", files={"file": (filename, make_file_bytes(df, "csv"))})
    assert resp.status_code == 200
    return resp.json()


# ---------- 可复现性 ----------
def test_ols_reproducible(client):
    client.post("/api/datasets/demo")
    body = {
        "dataset_id": 1, "name": "R", "dependent": "digital",
        "independents": ["migration"], "controls": ["gdp", "education"], "se": "hc1",
    }
    r1 = client.post("/api/regression/ols", json=body).json()
    r2 = client.post("/api/regression/ols", json=body).json()
    assert r1["coefficients"] == r2["coefficients"]
    assert r1["r_squared"] == r2["r_squared"]
    assert r1["f_statistic"] == r2["f_statistic"]
    assert r1["observations"] == r2["observations"]


def test_fixed_effects_reproducible(client):
    client.post("/api/datasets/demo")
    body = {
        "dataset_id": 1, "name": "FE", "dependent": "digital",
        "independents": ["migration"], "entity_variable": "province",
        "time_variable": "year", "effects": ["entity", "time"],
    }
    r1 = client.post("/api/regression/fixed-effects", json=body).json()
    r2 = client.post("/api/regression/fixed-effects", json=body).json()
    assert r1["coefficients"] == r2["coefficients"]
    assert r1["within_r_squared"] == r2["within_r_squared"]


def test_table_reproducible(client):
    client.post("/api/datasets/demo")
    client.post("/api/regression/ols", json={"dataset_id": 1, "name": "M", "dependent": "digital", "independents": ["migration"]})
    models = client.get("/api/models").json()
    mid = models[0]["id"]
    t1 = client.post("/api/tables/regression/preview", json={"model_ids": [mid]}).json()
    t2 = client.post("/api/tables/regression/preview", json={"model_ids": [mid]}).json()
    assert t1 == t2


# ---------- 错误处理 ----------
def test_ols_empty_data(client):
    ds = _upload(client, pd.DataFrame({"y": [], "x": []}))
    resp = client.post("/api/regression/ols", json={"dataset_id": ds["id"], "dependent": "y", "independents": ["x"]})
    assert resp.status_code == 400
    assert "观测不足" in resp.json()["detail"]


def test_ols_missing_y(client):
    ds = _upload(client, pd.DataFrame({"y": [None, None, None], "x": [1.0, 2.0, 3.0]}))
    resp = client.post("/api/regression/ols", json={"dataset_id": ds["id"], "dependent": "y", "independents": ["x"]})
    assert resp.status_code == 400
    assert "观测不足" in resp.json()["detail"]


def test_ols_missing_x(client):
    ds = _upload(client, pd.DataFrame({"y": [1.0, 2.0, 3.0], "x": [None, None, None]}))
    resp = client.post("/api/regression/ols", json={"dataset_id": ds["id"], "dependent": "y", "independents": ["x"]})
    assert resp.status_code == 400


def test_ols_string_y(client):
    ds = _upload(client, pd.DataFrame({"y": ["a", "b", "c"], "x": [1.0, 2.0, 3.0]}))
    resp = client.post("/api/regression/ols", json={"dataset_id": ds["id"], "dependent": "y", "independents": ["x"]})
    assert resp.status_code == 400
    assert "数值类型" in resp.json()["detail"]


def test_ols_perfect_collinearity(client):
    ds = _upload(client, pd.DataFrame({"y": [1.0, 2.0, 3.0, 4.0], "x1": [1.0, 2.0, 3.0, 4.0], "x2": [1.0, 2.0, 3.0, 4.0]}))
    resp = client.post("/api/regression/ols", json={"dataset_id": ds["id"], "dependent": "y", "independents": ["x1", "x2"]})
    assert resp.status_code == 400
    assert "完全共线" in resp.json()["detail"]


def test_fe_missing_panel_id(client):
    client.post("/api/datasets/demo")
    resp = client.post(
        "/api/regression/fixed-effects",
        json={"dataset_id": 1, "dependent": "digital", "independents": ["migration"], "entity_variable": "nonexistent", "time_variable": "year", "effects": ["entity"]},
    )
    assert resp.status_code == 400
    assert "不存在" in resp.json()["detail"]


def test_fe_missing_time(client):
    client.post("/api/datasets/demo")
    resp = client.post(
        "/api/regression/fixed-effects",
        json={"dataset_id": 1, "dependent": "digital", "independents": ["migration"], "entity_variable": "province", "time_variable": "", "effects": ["entity"]},
    )
    assert resp.status_code == 400


def test_insufficient_observations(client):
    ds = _upload(client, pd.DataFrame({"y": [1.0], "x": [2.0]}))
    resp = client.post("/api/regression/ols", json={"dataset_id": ds["id"], "dependent": "y", "independents": ["x"]})
    assert resp.status_code == 400
    assert "观测不足" in resp.json()["detail"]
