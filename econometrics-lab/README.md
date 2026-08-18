# Econometrics Lab

**AI-Powered Empirical Research Platform**

面向经济学本科生、研究生和实证研究者的计量经济学研究工作台。把实证论文中「数据 → 描述统计 → 相关性分析 → 回归 → 结果整理 → 论文级表格和图形 → 导出」的完整流程整合到一个本地应用中。所有统计计算由 Python 计量引擎完成，前端只负责配置与展示——**没有任何硬编码结果，数字逐位可复现**。

## Features

- **数据管理**：上传 CSV / XLSX / XLS / DTA，自动类型识别、数据质量检查（缺失/重复/常量/IQR 离群）、数据预览（分页/搜索/排序）
- **变量字典**：编辑 Label / Role / Description，自动面板结构检测（Entity × Time，Balanced / Unbalanced）
- **描述统计**：N / Mean / SD / Min / P25 / Median / P75 / Max，统计量可自选
- **相关性**：Pearson / Spearman，系数 + p 值 + 显著性星号；**VIF** 共线性诊断
- **回归**：OLS（Conventional / HC1 / HC3 / Clustered SE）、Fixed Effects（Entity / Time / Two-way FE + 聚类 SE）
- **论文级表格**：多模型合并回归表（系数 / SE 两行、星号、footer）、描述统计表、相关表；Notes 自动生成
- **图形实验室**：Histogram / Scatter（+OLS 拟合线）/ Time Series（按组多线）/ Coefficient Plot（95% CI 误差条）；PNG(300 DPI) / SVG 导出
- **导出中心**：CSV / XLSX / LaTeX / HTML，文件名自动生成，数字与引擎逐位一致
- **一键 Demo**：`Load Demo Project` 加载完整演示（30 省 × 10 年面板，含模型与表格）
- **可复现性**：固定随机种子 + 确定性引擎，同配置二次运行结果完全一致

## Architecture

```
┌─────────────────────────────────────────────────────┐
│  Frontend (Next.js 16 + TypeScript + Tailwind)      │
│  配置 / 展示 / 图表 / 表格 / 导出入口 / 交互状态      │
└──────────────────────┬──────────────────────────────┘
                       │  HTTP / JSON（前端不碰统计库）
┌──────────────────────▼──────────────────────────────┐
│  FastAPI（Pydantic 校验、结构化 JSON、清晰错误）      │
└──────────────────────┬──────────────────────────────┘
┌──────────────────────▼──────────────────────────────┐
│  Service Layer（编排：读取 → 计算 → 持久化 → 返回）   │
│  dataset / econometrics / table / export / project   │
└──────────────────────┬──────────────────────────────┘
┌──────────────────────▼──────────────────────────────┐
│  Econometrics Engine（backend/econometrics/）        │
│  statsmodels · linearmodels · scipy · pandas         │
│  描述统计 / 相关 / VIF / OLS / Fixed Effects / 星号   │
└──────────────────────┬──────────────────────────────┘
┌──────────────────────▼──────────────────────────────┐
│  SQLAlchemy / SQLite（本地存储，可迁移 PostgreSQL）  │
│  Project · Dataset · Variable · RegressionModel     │
│  RegressionResult · Table · TableModel              │
└─────────────────────────────────────────────────────┘
```

## Tech Stack

| 层 | 技术 |
|---|---|
| Frontend | Next.js 16, TypeScript, React 19, Tailwind CSS v4, Recharts, html-to-image |
| Backend | Python 3.12, FastAPI, Pydantic v2, pandas, numpy, scipy, statsmodels, linearmodels |
| Database | SQLite + SQLAlchemy 2.0（Schema 可平滑迁移 PostgreSQL） |
| File | openpyxl（XLSX）、xlrd（XLS）、pandas（CSV / DTA） |
| Fonts | Inter（正文）、IBM Plex Mono（数据表）、Times New Roman（论文输出） |

## Installation

### Backend

```bash
cd econometrics-lab/backend
python -m venv .venv
# Windows: .venv\Scripts\activate    Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

### Frontend

```bash
cd econometrics-lab/frontend
npm install
```

## Running Locally

```bash
# 终端 1：后端（端口 8000）
cd econometrics-lab/backend
.venv/Scripts/python -m uvicorn app.main:app --port 8000 --reload

# 终端 2：前端（端口 3000）
cd econometrics-lab/frontend
npm run dev
```

浏览器打开 http://127.0.0.1:3000 。后端 API 文档：http://127.0.0.1:8000/docs

> 注意：Windows 上 `localhost` 可能解析到 IPv6 导致连接失败，统一用 `127.0.0.1`。前端已通过 Next.js `rewrites` 把 `/api/*` 代理到后端，无 CORS 问题。

## Demo

首页点击 **Load Demo Project**，一键加载：

- `demo_panel.csv`：30 个省级行政区 × 10 年（2012–2021）= 300 观测，变量 `province / year / digital / migration / gdp / education / urbanization / investment`（合成数据，digital 由 gdp/城镇化/教育驱动）
- 变量角色已配置（province→Entity、year→Time）
- Baseline OLS + Entity FE 两个模型
- 回归表 + 描述统计表 + 相关表

流程演示：数据 → 质量检查 → 变量字典 → 描述统计 → 相关/VIF → OLS → FE → 表格 → 系数图 → 导出。

## Econometric Methods

| 方法 | 实现 |
|---|---|
| 描述统计 | 自定义实现（numpy/pandas） |
| Pearson / Spearman | scipy.stats |
| VIF | statsmodels OLS 逐变量回归，`1/(1-R²)` |
| OLS | statsmodels；HC1/HC3 稳健 SE、按任意列聚类 SE |
| Fixed Effects | linearmodels.PanelOLS；Entity/Time/Two-way、按 Entity/Time/任意列聚类 |
| 显著性星号 | 严格：p<0.01→***，p<0.05→**，p<0.10→* |
| 统计量 | 年化收益、最大回撤、Sharpe、胜率、跟踪误差（ETF 终端复用同源 engine） |

**正确性保证**：OLS 系数/R² 与手工矩阵 `(X'X)⁻¹X'y` 逐位核对；FE 系数与组内（demean）OLS 逐位核对；完全共线性用设计矩阵秩主动检测。

## Export Formats

| 对象 | 格式 |
|---|---|
| 表格（回归/描述/相关） | CSV · XLSX · LaTeX · HTML |
| 数据集 | CSV · XLSX |
| 图形 | PNG (300 DPI) · SVG |

文件名自动生成，如 `table_01_descriptive_statistics.xlsx`、`table_01_baseline_regression.tex`、`dataset_01_demo_panel.csv`。LaTeX 输出可直接放入论文（`\begin{table}`，不依赖外部 package）。

## Project Structure

```
econometrics-lab/
├── README.md
├── .env.example
├── backend/
│   ├── econometrics/            # 独立计量引擎包（只做计算）
│   │   ├── descriptive.py       # 描述统计
│   │   ├── correlation.py       # 相关分析
│   │   ├── diagnostics.py       # VIF
│   │   ├── ols.py               # OLS（多标准误）
│   │   ├── fixed_effects.py     # PanelOLS
│   │   ├── formatting.py        # 显著性星号
│   │   └── engine.py            # 统一入口
│   ├── app/
│   │   ├── main.py              # FastAPI 入口
│   │   ├── config.py            # 配置（读 .env）
│   │   ├── database.py          # SQLAlchemy
│   │   ├── models/              # ORM：Project/Dataset/Variable/RegressionModel/RegressionResult/Table/TableModel
│   │   ├── schemas/             # Pydantic 校验
│   │   ├── repositories/        # 数据访问层
│   │   ├── services/            # 编排层（dataset/econometrics/table/export/project）
│   │   ├── engine/              # 数据引擎（reader/types/quality/panel/demo）
│   │   └── api/                 # 路由（health/datasets/regression/tables）
│   ├── tests/                   # pytest（77 测试）
│   ├── data/                    # SQLite + 上传文件（本地）
│   ├── requirements.txt
│   └── pyproject.toml
└── frontend/
    └── src/
        ├── app/(dashboard)/     # 各模块页面（overview/data/variables/regression/tables/figures/export）
        ├── components/          # 侧栏/表格/图表/工具栏等
        └── lib/                 # API 客户端 + 类型 + 数据集上下文
```

## Testing

```bash
# 后端（77 个测试：上传/引擎数值验证/API/表格/导出/可复现性/错误处理）
cd econometrics-lab/backend && .venv/Scripts/python -m pytest tests/

# 前端
cd econometrics-lab/frontend && npm run test
```

## Future Roadmap

- [ ] 回归表格重排模型 / 更多表样式
- [ ] 描述统计 / 相关性的独立页面（引擎已就绪）
- [ ] 面板数据更多诊断（Hausman 检验等）
- [ ] PostgreSQL 迁移 + 多用户
- [ ] Word (DOCX) 导出
- [ ] V2：更大数据集的分页后端引擎、DAG 化研究流程
