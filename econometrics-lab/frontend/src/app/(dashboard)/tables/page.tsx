"use client";

import { useCallback, useEffect, useState } from "react";
import DatasetToolbar from "@/components/dataset-toolbar";
import PaperTable from "@/components/paper-table";
import { Empty, ErrorBox, PageHeader } from "@/components/ui";
import { useActiveDataset } from "@/lib/dataset-context";
import {
  buildCorrelationTable,
  buildDescriptiveTable,
  buildRegressionTable,
  deleteTable,
  getModels,
  getTable,
  getTables,
  getVariables,
  RegressionModelOut,
  saveTable,
  SavedTable,
  TableData,
  updateTable,
  Variable,
} from "@/lib/api";

type Tab = "regression" | "descriptive" | "correlation";

const TABS: { key: Tab; label: string }[] = [
  { key: "regression", label: "Regression Table" },
  { key: "descriptive", label: "Descriptive Table" },
  { key: "correlation", label: "Correlation Table" },
];

const ALL_STATS = ["n", "mean", "sd", "min", "p25", "median", "p75", "max"];
const STAT_LABELS: Record<string, string> = {
  n: "N", mean: "Mean", sd: "SD", min: "Min", p25: "P25", median: "Median", p75: "P75", max: "Max",
};

const fieldCls =
  "w-full rounded border border-border bg-white px-3 py-1.5 text-[13px] outline-none focus:border-accent";
const labelCls = "mb-1 block font-mono text-[11px] uppercase tracking-widest text-faint";
const btnCls =
  "rounded border border-border bg-white px-3 py-1.5 text-[13px] hover:border-accent hover:text-accent disabled:opacity-50";

export default function TablesPage() {
  const { dataset, loading } = useActiveDataset();
  const [tab, setTab] = useState<Tab>("regression");
  const [models, setModels] = useState<RegressionModelOut[]>([]);
  const [vars, setVars] = useState<Variable[]>([]);
  const [selectedModels, setSelectedModels] = useState<number[]>([]);
  const [selVars, setSelVars] = useState<string[]>([]);
  const [stats, setStats] = useState<string[]>(ALL_STATS);
  const [method, setMethod] = useState("pearson");
  const [decimals, setDecimals] = useState(3);
  const [result, setResult] = useState<TableData | null>(null);
  const [savedTables, setSavedTables] = useState<SavedTable[]>([]);
  const [viewing, setViewing] = useState<SavedTable | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [m, t] = await Promise.all([getModels(), getTables()]);
      setModels(m);
      setSavedTables(t);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!dataset) {
      setVars([]);
      return;
    }
    getVariables(dataset.id)
      .then(setVars)
      .catch((e) => setError(e instanceof Error ? e.message : "加载变量失败"));
  }, [dataset?.id]);

  const numericVars = vars.filter((v) => v.type === "numeric").map((v) => v.name);
  const allVars = vars.map((v) => v.name);

  const toggle = (list: string[], set: (x: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const toggleModel = (id: number) =>
    setSelectedModels((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    );

  const build = async () => {
    setError(null);
    setBusy(true);
    setResult(null);
    setViewing(null);
    try {
      let res: TableData;
      if (tab === "regression") {
        if (selectedModels.length === 0) throw new Error("请至少选择一个回归模型");
        res = await buildRegressionTable(selectedModels, decimals);
        if (!title) setTitle("Regression Results");
      } else if (tab === "descriptive") {
        if (!dataset || selVars.length === 0) throw new Error("请选择至少一个变量");
        res = await buildDescriptiveTable({ dataset_id: dataset.id, variables: selVars, stats, decimals });
        if (!title) setTitle("Descriptive Statistics");
      } else {
        if (!dataset || selVars.length < 2) throw new Error("相关分析至少需要 2 个变量");
        res = await buildCorrelationTable({ dataset_id: dataset.id, variables: selVars, method, decimals });
        if (!title) setTitle("Correlation Matrix");
      }
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "构建失败");
    } finally {
      setBusy(false);
    }
  };

  const doSave = async () => {
    if (!result) return;
    try {
      const body =
        tab === "regression"
          ? {
              name: `Table ${savedTables.length + 1}`,
              table_type: "regression",
              decimals,
              model_ids: selectedModels,
              title,
              notes,
            }
          : {
              name: `Table ${savedTables.length + 1}`,
              table_type: tab,
              decimals,
              config: {
                dataset_id: dataset!.id,
                variables: selVars,
                ...(tab === "descriptive" ? { stats } : { method }),
              },
              title,
              notes,
            };
      await saveTable(body);
      setSavedTables(await getTables());
      setTitle("");
      setNotes("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    }
  };

  const viewSaved = async (t: SavedTable) => {
    try {
      const detail = await getTable(t.id);
      setResult(detail.content);
      setViewing(t);
      setTab(detail.table_type as Tab);
      setTitle(detail.title || "");
      setNotes(detail.notes || "");
      setDecimals(detail.decimals);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载表格失败");
    }
  };

  const removeSaved = async (id: number) => {
    await deleteTable(id);
    setSavedTables(await getTables());
    if (viewing?.id === id) {
      setViewing(null);
      setResult(null);
    }
  };

  const renameSaved = async (t: SavedTable) => {
    const name = prompt("重命名表格", t.name);
    if (name && name !== t.name) {
      await updateTable(t.id, { name });
      setSavedTables(await getTables());
    }
  };

  if (loading) return <main className="px-8 py-8 text-sm text-muted">加载中…</main>;

  return (
    <div className="mx-auto max-w-7xl px-8 py-8">
      <PageHeader title="Tables" zh="论文级表格构建器" actions={<DatasetToolbar />} />

      {error && <div className="mt-4"><ErrorBox message={error} /></div>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        {/* 左：配置 */}
        <div className="space-y-4">
          <div className="flex gap-1 rounded border border-border p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setResult(null);
                  setViewing(null);
                }}
                className={`flex-1 rounded px-2 py-1.5 text-[12px] ${
                  tab === t.key ? "bg-accent/10 font-medium text-accent" : "text-muted hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "regression" && (
            <div className="rounded border border-border p-4">
              <div className={labelCls}>Select Regression Models</div>
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {models.length === 0 && <p className="text-[12px] text-faint">暂无已保存模型，请先在 Regression 页运行。</p>}
                {models.map((m) => {
                  const on = selectedModels.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() => toggleModel(m.id)}
                      className={`flex w-full items-center justify-between rounded border px-3 py-1.5 text-left text-[13px] ${
                        on ? "border-accent bg-accent/10 text-accent" : "border-border text-muted hover:border-accent"
                      }`}
                    >
                      <span>{m.name}</span>
                      <span className="font-mono text-[11px] text-faint">
                        {m.model_type === "fixed_effects" ? "FE" : "OLS"} · {m.dependent_variable}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(tab === "descriptive" || tab === "correlation") && (
            <div className="rounded border border-border p-4">
              <div className={labelCls}>Variables</div>
              <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
                {numericVars.map((v) => {
                  const on = selVars.includes(v);
                  return (
                    <button
                      key={v}
                      onClick={() => toggle(selVars, setSelVars, v)}
                      className={`rounded border px-2 py-0.5 font-mono text-[12px] ${
                        on ? "border-accent bg-accent/10 text-accent" : "border-border text-muted hover:border-accent"
                      }`}
                    >
                      {v}
                    </button>
                  );
                })}
              </div>
              {tab === "descriptive" && (
                <div className="mt-3">
                  <div className={labelCls}>Statistics</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_STATS.map((s) => {
                      const on = stats.includes(s);
                      return (
                        <button
                          key={s}
                          onClick={() => toggle(stats, setStats, s)}
                          className={`rounded border px-2 py-0.5 text-[12px] ${
                            on ? "border-accent bg-accent/10 text-accent" : "border-border text-muted"
                          }`}
                        >
                          {STAT_LABELS[s]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {tab === "correlation" && (
                <div className="mt-3">
                  <div className={labelCls}>Method</div>
                  <select className={fieldCls} value={method} onChange={(e) => setMethod(e.target.value)}>
                    <option value="pearson">Pearson</option>
                    <option value="spearman">Spearman</option>
                  </select>
                </div>
              )}
            </div>
          )}

          <div className="rounded border border-border p-4">
            <div className={labelCls}>Decimals</div>
            <select className={fieldCls} value={decimals} onChange={(e) => setDecimals(Number(e.target.value))}>
              <option value={2}>2</option>
              <option value={3}>3</option>
              <option value={4}>4</option>
            </select>
            <button
              className="mt-4 w-full rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              disabled={busy}
              onClick={build}
            >
              {busy ? "构建中…" : "Build Table"}
            </button>
          </div>
        </div>

        {/* 右：预览 + 保存 + 已存表格 */}
        <div className="min-w-0 space-y-4">
          {result && (
            <>
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <input
                    className={`${fieldCls} max-w-xs`}
                    placeholder="Table Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                  <button className={btnCls} onClick={doSave}>
                    保存为 Table {savedTables.length + 1}
                  </button>
                </div>
                <PaperTable data={result} title={title} caption={notes || undefined} />
                <textarea
                  className={`${fieldCls} mt-3 min-h-20`}
                  placeholder="Table Notes（留空则用自动生成的 Notes）"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <div className="mt-3 rounded border border-border bg-panel px-4 py-3">
                  <div className={labelCls}>Auto Notes</div>
                  <pre className="whitespace-pre-wrap font-sans text-[12px] text-muted">{result.notes}</pre>
                </div>
              </div>
            </>
          )}

          {!result && !viewing && (
            <div className="rounded border border-dashed border-border">
              <Empty>配置左侧后点击 Build Table，论文级表格将显示在这里。</Empty>
            </div>
          )}

          <div className="rounded border border-border">
            <div className="border-b border-border px-5 py-3">
              <span className="font-mono text-[11px] uppercase tracking-widest text-faint">Saved Tables</span>
              <span className="ml-2 text-[12px] text-muted">{savedTables.length} 张</span>
            </div>
            {savedTables.length === 0 ? (
              <div className="px-5 py-4 text-[13px] text-muted">暂无已保存表格。</div>
            ) : (
              <div className="divide-y divide-border">
                {savedTables.map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-5 py-2.5 text-[13px]">
                    <button className="text-left hover:text-accent" onClick={() => viewSaved(t)}>
                      <span className="font-medium">{t.name}</span>
                      <span className="ml-2 text-muted">{t.title || "（无标题）"}</span>
                    </button>
                    <div className="flex gap-2 text-[12px]">
                      <button className="text-muted hover:text-foreground" onClick={() => renameSaved(t)}>重命名</button>
                      <button className="text-red-500 hover:text-red-700" onClick={() => removeSaved(t.id)}>删除</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
