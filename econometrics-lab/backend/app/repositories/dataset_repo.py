"""数据访问层：Project / Dataset / Variable 的数据库操作。"""
from sqlalchemy.orm import Session

from ..models import Dataset, Project, Variable


def get_or_create_default_project(db: Session) -> Project:
    project = db.query(Project).order_by(Project.id).first()
    if project is None:
        project = Project(name="Default Project", description="默认本地研究项目")
        db.add(project)
        db.commit()
        db.refresh(project)
    return project


def create_dataset(
    db: Session,
    *,
    project_id: int,
    name: str,
    filename: str,
    file_path: str,
    observations: int,
    variables: int,
    synthetic: bool = False,
) -> Dataset:
    ds = Dataset(
        project_id=project_id,
        name=name,
        filename=filename,
        file_path=file_path,
        observations=observations,
        variables=variables,
        synthetic=synthetic,
    )
    db.add(ds)
    db.commit()
    db.refresh(ds)
    return ds


def list_datasets(db: Session) -> list[Dataset]:
    return db.query(Dataset).order_by(Dataset.created_at.desc()).all()


def get_dataset(db: Session, dataset_id: int) -> Dataset | None:
    return db.get(Dataset, dataset_id)


def create_variables(db: Session, dataset_id: int, type_map: dict[str, str]) -> list[Variable]:
    rows = [
        Variable(dataset_id=dataset_id, name=name, type=var_type, role="unused", order=i)
        for i, (name, var_type) in enumerate(type_map.items())
    ]
    db.add_all(rows)
    db.commit()
    for row in rows:
        db.refresh(row)
    return rows


def list_variables(db: Session, dataset_id: int) -> list[Variable]:
    return db.query(Variable).filter(Variable.dataset_id == dataset_id).order_by(Variable.order).all()


def get_variable(db: Session, variable_id: int) -> Variable | None:
    return db.get(Variable, variable_id)


def update_variable(db: Session, variable: Variable, **fields) -> Variable:
    for key, value in fields.items():
        if value is not None:
            setattr(variable, key, value)
    db.commit()
    db.refresh(variable)
    return variable
