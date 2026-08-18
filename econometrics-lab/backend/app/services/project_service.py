"""项目级编排：一键加载完整 Demo 项目（幂等）。"""
from sqlalchemy.orm import Session

from ..repositories import dataset_repo, regression_repo, table_repo
from . import dataset_service, econometrics_service

DEMO_MODEL_NAME = "Baseline OLS"
DEMO_FE_NAME = "Entity FE"
DEMO_TABLE_NAME = "Table 1"


def load_demo_project(db: Session) -> dict:
    """加载完整演示项目：数据集 + 变量角色 + 模型 + 表格，重复调用不产生重复对象。"""
    # 1. Demo 数据集（复用已存在的 synthetic 数据集）
    demo = next((d for d in dataset_repo.list_datasets(db) if d.synthetic), None)
    if demo is None:
        demo = dataset_service.load_demo(db)
    ds_id = demo.id

    # 2. 变量角色
    for v in dataset_repo.list_variables(db, ds_id):
        if v.name == "province":
            dataset_repo.update_variable(db, v, role="entity_id")
        elif v.name == "year":
            dataset_repo.update_variable(db, v, role="time")

    # 3. 模型（幂等：同名已存在则复用）
    existing = {m.name: m for m in regression_repo.list_models(db)}
    if DEMO_MODEL_NAME in existing:
        ols_id = existing[DEMO_MODEL_NAME].id
    else:
        res = econometrics_service.run_ols(
            db,
            dataset_id=ds_id,
            name=DEMO_MODEL_NAME,
            dependent="digital",
            independents=["migration"],
            controls=["gdp", "education"],
            se="hc1",
            cluster=None,
        )
        ols_id = res["model_id"]

    if DEMO_FE_NAME in existing:
        fe_id = existing[DEMO_FE_NAME].id
    else:
        res = econometrics_service.run_fixed_effects(
            db,
            dataset_id=ds_id,
            name=DEMO_FE_NAME,
            dependent="digital",
            independents=["migration"],
            controls=[],
            entity_variable="province",
            time_variable="year",
            effects=["entity"],
            cluster=None,
        )
        fe_id = res["model_id"]

    # 4. 表格（幂等）
    existing_tables = {t.name for t in table_repo.list_tables(db)}
    created_tables = []
    if DEMO_TABLE_NAME not in existing_tables:
        t = table_repo.create_table(
            db,
            project_id=dataset_repo.get_or_create_default_project(db).id,
            name=DEMO_TABLE_NAME,
            table_number=1,
            title="Baseline Regression",
            notes="",
            table_type="regression",
            decimals=3,
            model_ids=[ols_id, fe_id],
        )
        created_tables.append(t.id)
    if "Table 2" not in existing_tables:
        t = table_repo.create_table(
            db,
            project_id=dataset_repo.get_or_create_default_project(db).id,
            name="Table 2",
            table_number=2,
            title="Descriptive Statistics",
            notes="",
            table_type="descriptive",
            decimals=3,
            config={"dataset_id": ds_id, "variables": ["gdp", "digital", "migration"], "stats": None},
        )
        created_tables.append(t.id)
    if "Table 3" not in existing_tables:
        t = table_repo.create_table(
            db,
            project_id=dataset_repo.get_or_create_default_project(db).id,
            name="Table 3",
            table_number=3,
            title="Correlation Matrix",
            notes="",
            table_type="correlation",
            decimals=3,
            config={"dataset_id": ds_id, "variables": ["gdp", "digital", "migration", "urbanization"], "method": "pearson"},
        )
        created_tables.append(t.id)

    return {
        "dataset_id": ds_id,
        "variables_ready": True,
        "models": [ols_id, fe_id],
        "tables_created": created_tables,
        "message": "Demo project loaded.",
    }
