// 前端 API 客户端：统一走 Next.js /api 代理到 FastAPI 后端。
// 所有类型与后端 Pydantic schema 一一对应。
//
// 部署：线上用 NEXT_PUBLIC_BACKEND_URL 指向部署后的 FastAPI（如 Render），
// 开发环境不设置时回退到相对路径（由 Next dev 代理到本地后端）。

export const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL ?? "";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error((body as { detail?: string })?.detail ?? `请求失败 (${res.status})`);
  }
  return res.json() as Promise<T>;
}

// ---------- 类型 ----------
export interface Dataset {
  id: number;
  project_id: number;
  name: string;
  filename: string;
  observations: number;
  variables: number;
  synthetic: boolean;
  created_at: string;
}

export interface ColumnInfo {
  name: string;
  type: string;
}

export interface PreviewData {
  dataset_id: number;
  observations: number;
  columns: ColumnInfo[];
  rows: Record<string, unknown>[];
  page: number;
  page_size: number;
  total_pages: number;
  total_rows: number;
  missing_total: number;
}

export interface Variable {
  id: number;
  name: string;
  label: string;
  type: string;
  role: string;
  description: string;
  order: number;
}

export interface MissingRow {
  variable: string;
  missing: number;
  missing_pct: number;
}

export interface OutlierRow {
  variable: string;
  outliers: number;
  lower_bound: number;
  upper_bound: number;
}

export interface QualityData {
  dataset_id: number;
  observations: number;
  variables: number;
  missing_rows: MissingRow[];
  total_missing: number;
  duplicate_rows: number;
  constant_variables: string[];
  outliers: OutlierRow[];
  types: Record<string, string>;
}

export interface PanelData {
  ready: boolean;
  message?: string | null;
  error?: string | null;
  entity_variable?: string | null;
  time_variable?: string | null;
  n_entities?: number | null;
  n_periods?: number | null;
  duplicate_entity_time?: number | null;
  balanced?: boolean | null;
  structure?: string | null;
  panel_type?: string | null;
}

// ---------- 常量 ----------
export const VARIABLE_ROLES = [
  { value: "unused", label: "Unused", zh: "未使用" },
  { value: "dependent", label: "Dependent", zh: "被解释变量" },
  { value: "independent", label: "Independent", zh: "解释变量" },
  { value: "control", label: "Control", zh: "控制变量" },
  { value: "entity_id", label: "Entity ID", zh: "个体 ID" },
  { value: "time", label: "Time", zh: "时间变量" },
  { value: "fixed_effect", label: "Fixed Effect", zh: "固定效应" },
] as const;

export const TYPE_LABELS: Record<string, string> = {
  numeric: "numeric",
  categorical: "categorical",
  datetime: "datetime",
  boolean: "boolean",
  text: "text",
};

// ---------- API 函数 ----------
export const getDatasets = () => api<Dataset[]>("/api/datasets");

export const getPreview = (
  datasetId: number,
  params: { page?: number; page_size?: number; search?: string; sort_col?: string; sort_dir?: string },
) => {
  const q = new URLSearchParams();
  if (params.page) q.set("page", String(params.page));
  if (params.page_size) q.set("page_size", String(params.page_size));
  if (params.search) q.set("search", params.search);
  if (params.sort_col) q.set("sort_col", params.sort_col);
  if (params.sort_dir) q.set("sort_dir", params.sort_dir);
  return api<PreviewData>(`/api/datasets/${datasetId}/preview?${q.toString()}`);
};

export const getQuality = (datasetId: number) =>
  api<QualityData>(`/api/datasets/${datasetId}/quality`);

export const getVariables = (datasetId: number) =>
  api<Variable[]>(`/api/datasets/${datasetId}/variables`);

export const updateVariable = (variableId: number, patch: Partial<Pick<Variable, "label" | "role" | "description">>) =>
  api<Variable>(`/api/variables/${variableId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });

export const getPanel = (datasetId: number) =>
  api<PanelData>(`/api/datasets/${datasetId}/panel`);

export const loadDemo = () =>
  api<Dataset>("/api/datasets/demo", { method: "POST" });

export const uploadDataset = (file: File, name?: string) => {
  const form = new FormData();
  form.append("file", file);
  const q = name ? `?name=${encodeURIComponent(name)}` : "";
  return api<Dataset>(`/api/datasets/upload${q}`, { method: "POST", body: form });
};

// ---------- 计量分析 ----------
export interface Coefficient {
  name: string;
  coefficient: number;
  std_error: number | null;
  t_stat: number | null;
  p_value: number | null;
  ci_lower: number | null;
  ci_upper: number | null;
  significance: string;
}

export interface RegressionRun {
  model_id: number;
  name?: string;
  model_type: "ols" | "fixed_effects";
  dependent_variable: string;
  independent_variables: string[];
  controls: string[];
  observations: number;
  n_dropped?: number;
  r_squared?: number | null;
  adjusted_r_squared?: number | null;
  f_statistic?: number | null;
  f_p_value?: number | null;
  within_r_squared?: number | null;
  entities?: number | null;
  entity_variable?: string | null;
  time_variable?: string | null;
  effects?: string[];
  standard_error_type?: string;
  cluster_variable?: string | null;
  coefficients: Coefficient[];
}

const jsonPost = (path: string, body: unknown) =>
  api<RegressionRun>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const runOLS = (body: {
  dataset_id: number;
  name: string;
  dependent: string;
  independents: string[];
  controls: string[];
  se: string;
  cluster?: string | null;
}) => jsonPost("/api/regression/ols", body);

export const runFixedEffects = (body: {
  dataset_id: number;
  name: string;
  dependent: string;
  independents: string[];
  controls: string[];
  entity_variable: string;
  time_variable: string;
  effects: string[];
  cluster?: string | null;
}) => jsonPost("/api/regression/fixed-effects", body);

export interface ModelResult {
  id: number;
  variable: string;
  coefficient: number;
  std_error: number | null;
  t_stat: number | null;
  p_value: number | null;
  ci_lower: number | null;
  ci_upper: number | null;
  significance: string;
  observations: number | null;
  r_squared: number | null;
  adjusted_r_squared: number | null;
  within_r_squared: number | null;
  f_statistic: number | null;
  entities: number | null;
}

export interface RegressionModelOut {
  id: number;
  name: string;
  model_type: string;
  dependent_variable: string;
  independent_variables: string[];
  controls: string[];
  fixed_effects: string[];
  standard_error_type: string;
  cluster_variable: string | null;
  entity_variable: string | null;
  time_variable: string | null;
  created_at: string;
  results: ModelResult[];
}

export const getModels = () => api<RegressionModelOut[]>("/api/models");

// ---------- 表格 ----------
export interface TableCell {
  coef: string;
  se: string;
}

export interface RegressionTableData {
  table_type: "regression";
  decimals: number;
  model_names: string[];
  rows: { variable: string; cells: (TableCell | null)[] }[];
  footer: { label: string; values: string[] }[];
  notes: string;
}

export interface DescriptiveTableData {
  table_type: "descriptive";
  decimals: number;
  columns: string[];
  rows: { variable: string; n: number; cells: Record<string, string> }[];
  notes: string;
}

export interface CorrelationTableData {
  table_type: "correlation";
  method: string;
  decimals: number;
  variables: string[];
  rows: { variable: string; cells: string[] }[];
  notes: string;
}

export type TableData = RegressionTableData | DescriptiveTableData | CorrelationTableData;

export interface SavedTable {
  id: number;
  name: string;
  table_number: number;
  title: string;
  notes: string;
  table_type: string;
  decimals: number;
  model_ids: number[];
  config: Record<string, unknown> | null;
  created_at: string;
}

const jsonPostStr = (path: string, body: unknown) =>
  api<TableData>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const buildRegressionTable = (model_ids: number[], decimals = 3) =>
  jsonPostStr("/api/tables/regression/preview", { model_ids, decimals });

export const buildDescriptiveTable = (body: { dataset_id: number; variables: string[]; stats?: string[]; decimals?: number }) =>
  jsonPostStr("/api/tables/descriptive/preview", body);

export const buildCorrelationTable = (body: { dataset_id: number; variables: string[]; method?: string; decimals?: number }) =>
  jsonPostStr("/api/tables/correlation/preview", body);

export const getTables = () => api<SavedTable[]>("/api/tables");

export const saveTable = (body: {
  name: string;
  table_number?: number;
  title?: string;
  notes?: string;
  table_type: string;
  decimals?: number;
  model_ids?: number[];
  config?: Record<string, unknown> | null;
}) =>
  api<SavedTable>("/api/tables", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const getTable = (id: number) =>
  api<SavedTable & { content: TableData }>(`/api/tables/${id}`);

export const updateTable = (id: number, patch: Record<string, unknown>) =>
  api<{ id: number }>(`/api/tables/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });

export const deleteTable = (id: number) =>
  api<{ deleted: number }>(`/api/tables/${id}`, { method: "DELETE" });

// ---------- 图形 ----------
export interface FigureData {
  variables: string[];
  count: number;
  rows: Record<string, unknown>[];
}

export const getFigureData = (datasetId: number, variables: string[], limit = 2000) =>
  api<FigureData>("/api/figures/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataset_id: datasetId, variables, limit }),
  });

export interface OlsLine {
  x: string;
  y: string;
  intercept: number;
  slope: number;
  n: number;
}

export const getOlsLine = (datasetId: number, x: string, y: string) =>
  api<OlsLine>("/api/figures/ols-line", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataset_id: datasetId, x, y }),
  });

// ---------- 导出 ----------
export async function exportTableFile(tableId: number, format: string) {
  const res = await fetch(`${API_BASE}/api/export/table`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ table_id: tableId, format }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { detail?: string })?.detail ?? "导出失败");
  return res;
}

export async function exportDatasetFile(datasetId: number, format: string) {
  const res = await fetch(`${API_BASE}/api/export/dataset`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataset_id: datasetId, format }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { detail?: string })?.detail ?? "导出失败");
  return res;
}

export async function downloadBlob(res: Response) {
  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") ?? "";
  const match = disposition.match(/filename\*=UTF-8''([^;]+)/) || disposition.match(/filename="?([^";]+)"?/);
  const filename = match ? decodeURIComponent(match[1]) : "export";
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
