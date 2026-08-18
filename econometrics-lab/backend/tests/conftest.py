import io

import pandas as pd
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    """TestClient：临时 SQLite 数据库 + 临时上传目录。"""
    engine = create_engine(
        f"sqlite:///{tmp_path / 'test.db'}",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    upload_dir = str(tmp_path / "uploads")
    monkeypatch.setattr("app.services.dataset_service.settings.upload_dir", upload_dir)

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def sample_csv(tmp_path):
    """带缺失值/重复行/常量列/离群的示例 CSV。"""
    path = tmp_path / "sample.csv"
    pd.DataFrame(
        {
            "id": [1, 2, 2, 4, 5],                 # 重复行（第2、3行 id 都是2）
            "value": [10.0, 20.0, None, 40.0, 500.0],  # 缺失值 + 离群点 500
            "group": ["a", "b", "b", "a", "b"],    # 分类变量
            "const": [7, 7, 7, 7, 7],              # 常量变量
        }
    ).to_csv(path, index=False, encoding="utf-8")
    return path


@pytest.fixture()
def panel_csv(tmp_path):
    """平衡面板：3 entities × 2 periods。"""
    path = tmp_path / "panel.csv"
    rows = [
        {"entity": e, "time": t, "y": e * 10 + t, "x": e + t}
        for e in range(3)
        for t in range(2)
    ]
    pd.DataFrame(rows).to_csv(path, index=False, encoding="utf-8")
    return path


def make_file_bytes(df: pd.DataFrame, fmt: str) -> bytes:
    """把 DataFrame 转成指定格式的字节，供上传测试。"""
    buf = io.BytesIO()
    if fmt == "csv":
        return df.to_csv(index=False, encoding="utf-8").encode("utf-8")
    if fmt == "xlsx":
        df.to_excel(buf, index=False)
    elif fmt == "dta":
        df.to_stata(buf, write_index=False, version=118)
    return buf.getvalue()
