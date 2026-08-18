"use client";

import { useRef, useState } from "react";
import { loadDemo, uploadDataset } from "@/lib/api";
import { useActiveDataset } from "@/lib/dataset-context";

const selectCls =
  "rounded border border-border bg-white px-3 py-1.5 text-[13px] outline-none focus:border-accent";

const btnCls =
  "rounded border border-border bg-white px-3 py-1.5 text-[13px] hover:border-accent hover:text-accent disabled:opacity-50";

export default function DatasetToolbar() {
  const { datasets, dataset, setActive, refresh } = useActiveDataset();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy("uploading");
    setError(null);
    try {
      const ds = await uploadDataset(file);
      await refresh();
      setActive(ds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传失败");
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onDemo = async () => {
    setBusy("demo");
    setError(null);
    try {
      const ds = await loadDemo();
      await refresh();
      setActive(ds);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载演示数据失败");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        className={selectCls}
        value={dataset?.id ?? ""}
        onChange={(e) => {
          const d = datasets.find((x) => x.id === Number(e.target.value));
          if (d) setActive(d);
        }}
      >
        {datasets.length === 0 && <option value="">暂无数据集</option>}
        {datasets.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
            {d.synthetic ? " · Synthetic" : ""}
          </option>
        ))}
      </select>

      <button className={btnCls} onClick={() => fileRef.current?.click()} disabled={busy !== null}>
        上传数据 (CSV/XLSX/XLS/DTA)
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.xlsx,.xls,.dta"
        className="hidden"
        onChange={onFile}
      />

      <button className={btnCls} onClick={onDemo} disabled={busy !== null}>
        Load Demo Dataset
      </button>

      {busy && <span className="text-[12px] text-muted">处理中…</span>}
      {error && <span className="text-[12px] text-red-600">{error}</span>}
    </div>
  );
}
