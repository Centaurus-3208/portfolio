"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import DatasetToolbar from "@/components/dataset-toolbar";
import { Empty, ErrorBox, PageHeader, Stat, StatBar, TypeBadge } from "@/components/ui";
import { getQuality, QualityData } from "@/lib/api";
import { useActiveDataset } from "@/lib/dataset-context";

function Section({ title, zh, children }: { title: string; zh: string; children: ReactNode }) {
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

function SimpleTable({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr className="border-b border-border text-left font-mono text-[11px] text-muted">
          {headers.map((h) => (
            <th key={h} className="px-3 py-1.5 font-medium">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-border/50 last:border-0">
            {r.map((cell, j) => (
              <td key={j} className="px-3 py-1.5 tabular-nums">{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function QualityPage() {
  const { dataset, loading } = useActiveDataset();
  const [quality, setQuality] = useState<QualityData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dataset) {
      setQuality(null);
      return;
    }
    let cancelled = false;
    setError(null);
    getQuality(dataset.id)
      .then((q) => {
        if (!cancelled) setQuality(q);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "加载质量报告失败");
      });
    return () => {
      cancelled = true;
    };
  }, [dataset]);

  if (loading) return <main className="px-8 py-8 text-sm text-muted">加载中…</main>;

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <PageHeader title="Data Quality" zh="数据质量检查 · 只检测不删除" actions={<DatasetToolbar />} />

      {error && <div className="mt-4"><ErrorBox message={error} /></div>}

      {!dataset ? (
        <div className="mt-4"><Empty>暂无数据集。</Empty></div>
      ) : !quality ? (
        <div className="mt-4"><Empty>加载中…</Empty></div>
      ) : (
        <div className="mt-6 space-y-6">
          <StatBar>
            <Stat label="Observations" zh="观测数" value={quality.observations} />
            <Stat label="Variables" zh="变量数" value={quality.variables} />
            <Stat label="Missing Values" zh="缺失值" value={quality.total_missing} />
            <Stat label="Duplicate Rows" zh="重复行" value={quality.duplicate_rows} />
          </StatBar>

          <Section title="Variable Types" zh="变量类型">
            <SimpleTable
              headers={["Variable", "Type"]}
              rows={Object.entries(quality.types).map(([name, type]) => [
                name,
                <TypeBadge key={name} type={type} />,
              ])}
            />
          </Section>

          <Section title="Missing Values" zh="缺失值明细">
            {quality.missing_rows.length ? (
              <SimpleTable
                headers={["Variable", "Missing", "Missing %"]}
                rows={quality.missing_rows.map((r) => [r.variable, r.missing, `${r.missing_pct}%`])}
              />
            ) : (
              <p className="text-sm text-muted">无缺失值。</p>
            )}
          </Section>

          <Section title="Constant Variables" zh="常量变量（唯一值 ≤ 1）">
            {quality.constant_variables.length ? (
              <p className="text-sm text-foreground">{quality.constant_variables.join(", ")}</p>
            ) : (
              <p className="text-sm text-muted">无常量变量。</p>
            )}
          </Section>

          <Section title="Potential Outliers" zh="IQR 离群检测（Q1-1.5×IQR / Q3+1.5×IQR）">
            {quality.outliers.length ? (
              <>
                <p className="mb-3 text-[12px] text-muted">
                  Potential outliers detected. 仅提示，不自动删除任何数据。
                </p>
                <SimpleTable
                  headers={["Variable", "Outliers", "Lower Bound", "Upper Bound"]}
                  rows={quality.outliers.map((o) => [
                    o.variable,
                    o.outliers,
                    o.lower_bound,
                    o.upper_bound,
                  ])}
                />
              </>
            ) : (
              <p className="text-sm text-muted">未检测到离群值。</p>
            )}
          </Section>
        </div>
      )}
    </div>
  );
}
