"""计量 API 集成测试：描述统计 / 相关 / VIF / OLS / FE / 模型持久化 / 错误处理。"""


def _load_demo(client):
    resp = client.post("/api/datasets/demo")
    assert resp.status_code == 200
    return resp.json()


def test_descriptive_api(client):
    _load_demo(client)
    resp = client.post(
        "/api/statistics/descriptive",
        json={"dataset_id": 1, "variables": ["gdp", "digital", "province"]},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["n_variables"] == 2  # province 不是数值 → 跳过
    assert data["variables"][0]["variable"] == "gdp"
    assert "mean" in data["variables"][0] and "sd" in data["variables"][0]


def test_correlation_api(client):
    _load_demo(client)
    resp = client.post(
        "/api/statistics/correlation",
        json={"dataset_id": 1, "variables": ["gdp", "digital", "migration"]},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["method"] == "pearson"
    assert len(data["matrix"]) == 3
    # digital 与 gdp 强正相关（demo 数据构造的合理经济关系）
    assert data["matrix"][0][1]["coef"] > 0.7


def test_correlation_spearman_api(client):
    _load_demo(client)
    resp = client.post(
        "/api/statistics/correlation",
        json={"dataset_id": 1, "variables": ["gdp", "digital"], "method": "spearman"},
    )
    assert resp.status_code == 200
    assert resp.json()["method"] == "spearman"


def test_vif_api(client):
    _load_demo(client)
    resp = client.post(
        "/api/statistics/vif",
        json={"dataset_id": 1, "variables": ["gdp", "digital", "migration", "urbanization"]},
    )
    assert resp.status_code == 200
    rows = resp.json()
    assert len(rows) == 4
    assert all("variable" in r and "vif" in r for r in rows)


def test_ols_api(client):
    _load_demo(client)
    resp = client.post(
        "/api/regression/ols",
        json={
            "dataset_id": 1,
            "name": "Baseline OLS",
            "dependent": "digital",
            "independents": ["migration"],
            "controls": ["gdp", "education"],
            "se": "hc1",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["model_type"] == "ols"
    assert data["observations"] == 300
    assert data["standard_error_type"] == "hc1"
    assert data["model_id"] is not None
    names = [c["name"] for c in data["coefficients"]]
    assert "const" in names and "migration" in names
    mig = next(c for c in data["coefficients"] if c["name"] == "migration")
    assert mig["significance"] in ("", "*", "**", "***")
    assert mig["ci_lower"] <= mig["coefficient"] <= mig["ci_upper"]


def test_ols_clustered_api(client):
    _load_demo(client)
    resp = client.post(
        "/api/regression/ols",
        json={
            "dataset_id": 1,
            "name": "Clustered OLS",
            "dependent": "digital",
            "independents": ["migration"],
            "se": "clustered",
            "cluster": "province",
        },
    )
    assert resp.status_code == 200
    assert resp.json()["standard_error_type"] == "clustered"
    assert resp.json()["cluster_variable"] == "province"


def test_fixed_effects_api(client):
    _load_demo(client)
    variables = client.get("/api/datasets/1/variables").json()
    prov = next(v for v in variables if v["name"] == "province")
    year = next(v for v in variables if v["name"] == "year")
    client.put(f"/api/variables/{prov['id']}", json={"role": "entity_id"})
    client.put(f"/api/variables/{year['id']}", json={"role": "time"})

    resp = client.post(
        "/api/regression/fixed-effects",
        json={
            "dataset_id": 1,
            "name": "Entity FE",
            "dependent": "digital",
            "independents": ["migration"],
            "entity_variable": "province",
            "time_variable": "year",
            "effects": ["entity"],
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["model_type"] == "fixed_effects"
    assert data["observations"] == 300
    assert data["entities"] == 30
    assert data["within_r_squared"] is not None


def test_fixed_effects_two_way_api(client):
    _load_demo(client)
    resp = client.post(
        "/api/regression/fixed-effects",
        json={
            "dataset_id": 1,
            "name": "Two-way FE",
            "dependent": "digital",
            "independents": ["migration"],
            "entity_variable": "province",
            "time_variable": "year",
            "effects": ["entity", "time"],
            "cluster": "province",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["effects"] == ["entity", "time"]
    assert data["cluster_variable"] == "province"


def test_models_persist_and_query(client):
    _load_demo(client)
    client.post(
        "/api/regression/ols",
        json={"dataset_id": 1, "name": "M1", "dependent": "digital", "independents": ["migration"]},
    )
    models = client.get("/api/models").json()
    assert len(models) == 1
    assert models[0]["name"] == "M1"
    detail = client.get(f"/api/models/{models[0]['id']}").json()
    assert len(detail["results"]) == 2  # const + migration
    assert detail["results"][0]["observations"] == 300
    assert detail["results"][0]["r_squared"] is not None


def test_regression_error_returns_400(client):
    _load_demo(client)
    resp = client.post(
        "/api/regression/ols",
        json={"dataset_id": 1, "dependent": "digital", "independents": ["nonexistent"]},
    )
    assert resp.status_code == 400
    assert "变量不存在" in resp.json()["detail"]
