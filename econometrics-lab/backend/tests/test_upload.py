"""上传 API 测试：CSV / XLSX / DTA 上传与类型校验。"""
from tests.conftest import make_file_bytes


def test_upload_csv(client, sample_csv):
    with open(sample_csv, "rb") as f:
        resp = client.post("/api/datasets/upload", files={"file": ("sample.csv", f)})
    assert resp.status_code == 200
    data = resp.json()
    assert data["observations"] == 5
    assert data["variables"] == 4
    assert data["synthetic"] is False
    assert data["filename"] == "sample.csv"


def test_upload_xlsx(client):
    import pandas as pd

    df = pd.DataFrame({"a": [1, 2], "b": ["x", "y"]})
    resp = client.post(
        "/api/datasets/upload",
        files={"file": ("data.xlsx", make_file_bytes(df, "xlsx"))},
    )
    assert resp.status_code == 200
    assert resp.json()["observations"] == 2


def test_upload_dta(client):
    import pandas as pd

    df = pd.DataFrame({"a": [1, 2, 3], "b": [4.0, 5.0, 6.0]})
    resp = client.post(
        "/api/datasets/upload",
        files={"file": ("data.dta", make_file_bytes(df, "dta"))},
    )
    assert resp.status_code == 200
    assert resp.json()["observations"] == 3


def test_upload_unsupported_type(client):
    resp = client.post(
        "/api/datasets/upload",
        files={"file": ("data.txt", b"hello world")},
    )
    assert resp.status_code == 400
    assert "不支持" in resp.json()["detail"]
