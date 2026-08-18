"""API 集成测试：demo 加载 / 预览 / 质量 / 变量更新 / panel 检测。"""
import pandas as pd

from tests.conftest import make_file_bytes


def _load_demo(client):
    resp = client.post("/api/datasets/demo")
    assert resp.status_code == 200
    return resp.json()


def test_load_demo(client):
    ds = _load_demo(client)
    assert ds["observations"] == 300
    assert ds["variables"] == 8
    assert ds["synthetic"] is True
    assert ds["filename"] == "demo_panel.csv"


def test_preview_pagination(client):
    _load_demo(client)
    resp = client.get("/api/datasets/1/preview", params={"page": 2, "page_size": 50})
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_rows"] == 300
    assert data["total_pages"] == 6
    assert len(data["rows"]) == 50
    assert data["page"] == 2


def test_preview_search(client):
    _load_demo(client)
    resp = client.get("/api/datasets/1/preview", params={"search": "2020"})
    assert resp.status_code == 200
    assert resp.json()["total_rows"] == 30


def test_preview_sort(client):
    _load_demo(client)
    resp = client.get(
        "/api/datasets/1/preview", params={"sort_col": "gdp", "sort_dir": "desc", "page_size": 3}
    )
    data = resp.json()
    gdps = [r["gdp"] for r in data["rows"]]
    assert gdps == sorted(gdps, reverse=True)


def test_quality_report(client):
    _load_demo(client)
    resp = client.get("/api/datasets/1/quality")
    assert resp.status_code == 200
    data = resp.json()
    assert data["observations"] == 300
    assert data["duplicate_rows"] == 0
    assert data["total_missing"] == 0
    assert set(data["types"]) >= {"province", "year", "digital"}


def test_variable_update(client):
    _load_demo(client)
    variables = client.get("/api/datasets/1/variables").json()
    assert len(variables) == 8
    digital = next(v for v in variables if v["name"] == "digital")
    resp = client.put(
        f"/api/variables/{digital['id']}",
        json={"role": "dependent", "label": "Digital Index", "description": "数字化转型指数"},
    )
    assert resp.status_code == 200
    updated = resp.json()
    assert updated["role"] == "dependent"
    assert updated["label"] == "Digital Index"
    assert updated["description"] == "数字化转型指数"


def test_variable_update_not_found(client):
    resp = client.put("/api/variables/9999", json={"role": "dependent"})
    assert resp.status_code == 404


def test_panel_detection_via_api(client):
    _load_demo(client)
    variables = client.get("/api/datasets/1/variables").json()
    province = next(v for v in variables if v["name"] == "province")
    year = next(v for v in variables if v["name"] == "year")

    # 未设置角色时
    assert client.get("/api/datasets/1/panel").json()["ready"] is False

    client.put(f"/api/variables/{province['id']}", json={"role": "entity_id"})
    client.put(f"/api/variables/{year['id']}", json={"role": "time"})

    data = client.get("/api/datasets/1/panel").json()
    assert data["ready"] is True
    assert data["balanced"] is True
    assert data["n_entities"] == 30
    assert data["n_periods"] == 10
    assert data["structure"] == "30 entities × 10 periods"


def test_upload_then_variables_and_quality(client):
    df = pd.DataFrame({"x": [1, None, 3], "y": ["a", "b", "b"]})
    resp = client.post(
        "/api/datasets/upload",
        files={"file": ("d.csv", make_file_bytes(df, "csv"))},
    )
    ds = resp.json()
    variables = client.get(f"/api/datasets/{ds['id']}/variables").json()
    assert [v["name"] for v in variables] == ["x", "y"]
    assert variables[0]["type"] == "numeric"

    quality = client.get(f"/api/datasets/{ds['id']}/quality").json()
    assert quality["total_missing"] == 1
    assert quality["duplicate_rows"] == 0
