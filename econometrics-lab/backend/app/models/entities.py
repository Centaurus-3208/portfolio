from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from ..database import Base


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)
    description = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    datasets = relationship("Dataset", back_populates="project", cascade="all, delete-orphan")
    regression_models = relationship(
        "RegressionModel", back_populates="project", cascade="all, delete-orphan"
    )
    tables = relationship("Table", back_populates="project", cascade="all, delete-orphan")


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)          # 展示名
    filename = Column(String, nullable=False)      # 原始文件名
    file_path = Column(String, nullable=False)     # 保存路径（本地）
    observations = Column(Integer, default=0)
    variables = Column(Integer, default=0)
    synthetic = Column(Boolean, default=False)     # 是否为演示数据
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="datasets")
    var_rows = relationship(
        "Variable", back_populates="dataset", cascade="all, delete-orphan", order_by="Variable.order"
    )


class Variable(Base):
    __tablename__ = "variables"

    id = Column(Integer, primary_key=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id"), nullable=False)
    name = Column(String, nullable=False)              # 列名
    label = Column(String, default="")                 # 用户可编辑标签
    type = Column(String, default="")                  # numeric/categorical/datetime/boolean/text
    role = Column(String, default="unused")            # dependent/independent/control/entity_id/time/fixed_effect/unused
    description = Column(Text, default="")
    order = Column(Integer, default=0)

    dataset = relationship("Dataset", back_populates="var_rows")


class RegressionModel(Base):
    """一次已运行的回归模型配置。"""

    __tablename__ = "regression_models"

    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)
    model_type = Column(String, nullable=False)              # ols / fixed_effects
    dependent_variable = Column(String, nullable=False)
    independent_variables = Column(JSON, default=list)       # [str]
    controls = Column(JSON, default=list)                    # [str]
    fixed_effects = Column(JSON, default=list)               # ["entity","time"]
    standard_error_type = Column(String, default="conventional")
    cluster_variable = Column(String, nullable=True)
    entity_variable = Column(String, nullable=True)
    time_variable = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="regression_models")
    results = relationship("RegressionResult", back_populates="model", cascade="all, delete-orphan")


class RegressionResult(Base):
    """回归结果：每行一个变量系数；模型级统计量（N/R²/...）随行保存。"""

    __tablename__ = "regression_results"

    id = Column(Integer, primary_key=True)
    model_id = Column(Integer, ForeignKey("regression_models.id"), nullable=False)
    variable = Column(String, nullable=False)
    coefficient = Column(Float, nullable=False)
    std_error = Column(Float, nullable=True)
    t_stat = Column(Float, nullable=True)
    p_value = Column(Float, nullable=True)
    ci_lower = Column(Float, nullable=True)
    ci_upper = Column(Float, nullable=True)
    significance = Column(String, default="")

    # 模型级统计量
    observations = Column(Integer, nullable=True)
    r_squared = Column(Float, nullable=True)
    adjusted_r_squared = Column(Float, nullable=True)
    within_r_squared = Column(Float, nullable=True)
    f_statistic = Column(Float, nullable=True)
    entities = Column(Integer, nullable=True)

    model = relationship("RegressionModel", back_populates="results")


class Table(Base):
    """已保存的研究表格：回归表 / 描述统计表 / 相关表。"""

    __tablename__ = "tables"

    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)              # 表名（如 Table 1）
    table_number = Column(Integer, default=1)
    title = Column(String, default="")
    notes = Column(Text, default="")
    table_type = Column(String, default="regression")  # regression / descriptive / correlation
    decimals = Column(Integer, default=3)
    # descriptive/correlation 表的构建配置（JSON：dataset_id/variables/stats/method）
    config = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="tables")
    table_models = relationship(
        "TableModel", back_populates="table", cascade="all, delete-orphan", order_by="TableModel.position"
    )


class TableModel(Base):
    """回归表与回归模型的关联（保序）。"""

    __tablename__ = "table_models"

    id = Column(Integer, primary_key=True)
    table_id = Column(Integer, ForeignKey("tables.id"), nullable=False)
    model_id = Column(Integer, ForeignKey("regression_models.id"), nullable=False)
    position = Column(Integer, default=0)

    table = relationship("Table", back_populates="table_models")
