"""回归模型与结果的持久化。"""
from sqlalchemy.orm import Session

from ..models import RegressionModel, RegressionResult


def create_regression_model(
    db: Session,
    *,
    project_id: int,
    name: str,
    model_type: str,
    dependent_variable: str,
    independent_variables: list[str],
    controls: list[str],
    fixed_effects: list[str],
    standard_error_type: str,
    cluster_variable: str | None,
    entity_variable: str | None,
    time_variable: str | None,
) -> RegressionModel:
    model = RegressionModel(
        project_id=project_id,
        name=name,
        model_type=model_type,
        dependent_variable=dependent_variable,
        independent_variables=independent_variables,
        controls=controls,
        fixed_effects=fixed_effects,
        standard_error_type=standard_error_type,
        cluster_variable=cluster_variable,
        entity_variable=entity_variable,
        time_variable=time_variable,
    )
    db.add(model)
    db.commit()
    db.refresh(model)
    return model


def create_regression_results(
    db: Session,
    model_id: int,
    rows: list[dict],
    *,
    observations: int | None,
    r_squared: float | None,
    adjusted_r_squared: float | None,
    within_r_squared: float | None,
    f_statistic: float | None,
    entities: int | None,
) -> list[RegressionResult]:
    records = [
        RegressionResult(
            model_id=model_id,
            variable=r["name"],
            coefficient=r["coefficient"],
            std_error=r.get("std_error"),
            t_stat=r.get("t_stat"),
            p_value=r.get("p_value"),
            ci_lower=r.get("ci_lower"),
            ci_upper=r.get("ci_upper"),
            significance=r.get("significance", ""),
            observations=observations,
            r_squared=r_squared,
            adjusted_r_squared=adjusted_r_squared,
            within_r_squared=within_r_squared,
            f_statistic=f_statistic,
            entities=entities,
        )
        for r in rows
    ]
    db.add_all(records)
    db.commit()
    return records


def get_model(db: Session, model_id: int) -> RegressionModel | None:
    return db.get(RegressionModel, model_id)


def list_models(db: Session) -> list[RegressionModel]:
    return (
        db.query(RegressionModel)
        .order_by(RegressionModel.created_at.desc())
        .all()
    )
