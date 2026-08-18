"""研究表格的持久化（含回归表与模型的关联）。"""
from sqlalchemy.orm import Session

from ..models import Table, TableModel


def create_table(
    db: Session,
    *,
    project_id: int,
    name: str,
    table_number: int,
    title: str,
    notes: str,
    table_type: str,
    decimals: int,
    config: dict | None = None,
    model_ids: list[int] | None = None,
) -> Table:
    table = Table(
        project_id=project_id,
        name=name,
        table_number=table_number,
        title=title,
        notes=notes,
        table_type=table_type,
        decimals=decimals,
        config=config,
    )
    db.add(table)
    db.flush()
    if model_ids:
        db.add_all(
            TableModel(table_id=table.id, model_id=mid, position=i)
            for i, mid in enumerate(model_ids)
        )
    db.commit()
    db.refresh(table)
    return table


def list_tables(db: Session) -> list[Table]:
    return db.query(Table).order_by(Table.table_number).all()


def get_table(db: Session, table_id: int) -> Table | None:
    return db.get(Table, table_id)


def update_table(db: Session, table: Table, **fields) -> Table:
    for key, value in fields.items():
        if value is not None:
            setattr(table, key, value)
    db.commit()
    db.refresh(table)
    return table


def replace_table_models(db: Session, table: Table, model_ids: list[int]) -> None:
    db.query(TableModel).filter(TableModel.table_id == table.id).delete()
    db.add_all(
        TableModel(table_id=table.id, model_id=mid, position=i)
        for i, mid in enumerate(model_ids)
    )
    db.commit()
    db.refresh(table)


def delete_table(db: Session, table: Table) -> None:
    db.delete(table)
    db.commit()
