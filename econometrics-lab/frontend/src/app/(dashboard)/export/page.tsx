"use client";

import { useCallback, useEffect, useState } from "react";
import DatasetToolbar from "@/components/dataset-toolbar";
import { Empty, ErrorBox, PageHeader } from "@/components/ui";
import { useActiveDataset } from "@/lib/dataset-context";
import {
  downloadBlob,
  exportDatasetFile,
  exportTableFile,
  getDatasets,
  getTables,
  Dataset,
  SavedTable,
} from "@/lib/api";

const TABLE_FORMATS = [
  { value: "csv", label: "CSV" },
  { value: "xlsx", label: "Excel (.xlsx)" },
  { value: "latex", label: "LaTeX" },
  { value: "html", label: "HTML" },
];

const DATASET_FORMATS = [
  { value: "csv", label: "CSV" },
  { value: "xlsx", label: "Excel (.xlsx)" },
];

const labelCls = "mb-2 block font-mono text-[11px] uppercase tracking-widest text-faint";
const btnCls =
  "rounded border border-border bg-white px-3 py-1.5 text-[13px] hover:border-accent hover:text-accent disabled:opacity-50";

function Section({ title, zh, children }: { title: string; zh: string; children: React.ReactNode }) {
  return (
    <section className="rounded border border-border">
      <div className="border-b border-border px-5 py-3">
        <span className="font-mono text-[11px] uppercase tracking-widest text-faint">{title}</span>
        <span className="ml-2 text-[12px] text-muted">{zh}</span>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export default function ExportPage() {
  const [tables, setTables] = useState<SavedTable[]>([]);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [selTables, setSelTables] = useState<number[]>([]);
  const [selDatasets, setSelDatasets] = useState<number[]>([]);
  const [tableFmt, setTableFmt] = useState("xlsx");
  const [datasetFmt, setDatasetFmt] = useState("csv");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [t, d] = await Promise.all([getTables(), getDatasets()]);
      setTables(t);
      setDatasets(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载失败");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = (list: number[], set: (x: number[]) => void, id: number) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const exportSelectedTables = async () => {
    if (selTables.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      for (const id of selTables) {
        const res = await exportTableFile(id, tableFmt);
        await downloadBlob(res);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "导出失败");
    } finally {
      setBusy(false);
    }
  };

  const exportSelectedDatasets = async () => {
    if (selDatasets.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      for (const id of selDatasets) {
        const res = await exportDatasetFile(id, datasetFmt);
        await downloadBlob(res);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "导出失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <PageHeader title="Export" zh="导出中心 · 论文级文件" actions={<DatasetToolbar />} />

      {error && <div className="mt-4"><ErrorBox message={error} /></div>}

      <div className="mt-6 space-y-6">
        <Section title="Tables" zh="已保存的研究表格">
          <div className="mb-3 flex items-center gap-2">
            <div className={labelCls} style={{ marginBottom: 0 }}>Format</div>
            <select
              className="rounded border border-border bg-white px-3 py-1.5 text-[13px] outline-none focus:border-accent"
              value={tableFmt}
              onChange={(e) => setTableFmt(e.target.value)}
            >
              {TABLE_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
            <button
              className={`${btnCls} ml-auto bg-accent px-4 text-white hover:bg-accent-hover`}
              disabled={selTables.length === 0 || busy}
              onClick={exportSelectedTables}
            >
              Export Selected ({selTables.length})
            </button>
          </div>
          {tables.length === 0 ? (
            <p className="text-[13px] text-muted">暂无已保存表格，请先在 Tables 页构建。</p>
          ) : (
            <div className="space-y-1">
              {tables.map((t) => {
                const on = selTables.includes(t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => toggle(selTables, setSelTables, t.id)}
                    className={`flex w-full items-center justify-between rounded border px-3 py-2 text-left text-[13px] ${
                      on ? "border-accent bg-accent/10 text-accent" : "border-border text-muted hover:border-accent"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-faint">{on ? "☑" : "☐"}</span>
                      <span>{t.name}</span>
                      <span className="text-faint">· {t.title || "（无标题）"}</span>
                    </span>
                    <span className="font-mono text-[11px] text-faint">{t.table_type}</span>
                  </button>
                );
              })}
            </div>
          )}
        </Section>

        <Section title="Datasets" zh="已加载的数据集">
          <div className="mb-3 flex items-center gap-2">
            <div className={labelCls} style={{ marginBottom: 0 }}>Format</div>
            <select
              className="rounded border border-border bg-white px-3 py-1.5 text-[13px] outline-none focus:border-accent"
              value={datasetFmt}
              onChange={(e) => setDatasetFmt(e.target.value)}
            >
              {DATASET_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>
            <button
              className={`${btnCls} ml-auto bg-accent px-4 text-white hover:bg-accent-hover`}
              disabled={selDatasets.length === 0 || busy}
              onClick={exportSelectedDatasets}
            >
              Export Selected ({selDatasets.length})
            </button>
          </div>
          {datasets.length === 0 ? (
            <p className="text-[13px] text-muted">暂无数据集。</p>
          ) : (
            <div className="space-y-1">
              {datasets.map((d) => {
                const on = selDatasets.includes(d.id);
                return (
                  <button
                    key={d.id}
                    onClick={() => toggle(selDatasets, setSelDatasets, d.id)}
                    className={`flex w-full items-center justify-between rounded border px-3 py-2 text-left text-[13px] ${
                      on ? "border-accent bg-accent/10 text-accent" : "border-border text-muted hover:border-accent"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-faint">{on ? "☑" : "☐"}</span>
                      <span>{d.name}</span>
                      <span className="text-faint">· {d.observations} obs</span>
                    </span>
                    <span className="font-mono text-[11px] text-faint">
                      {d.synthetic ? "Synthetic" : d.filename}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Section>

        <Section title="Figures" zh="PNG / SVG 导出">
          <Empty>
            图的导出在 <a href="/figures" className="text-accent underline">Figures 页</a> 完成：
            生成图后使用右下角「PNG (300 DPI) / SVG」按钮下载，格式与论文风格一致。
          </Empty>
        </Section>
      </div>
    </div>
  );
}
