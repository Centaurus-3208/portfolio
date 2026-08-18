"use client";

import { useEffect, useState } from "react";
import DatasetToolbar from "@/components/dataset-toolbar";
import { Empty, ErrorBox, PageHeader, Stat, StatBar, TypeBadge } from "@/components/ui";
import { getPreview, PreviewData } from "@/lib/api";
import { useActiveDataset } from "@/lib/dataset-context";

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : String(value);
  return String(value);
}

export default function DataPage() {
  const { dataset, loading } = useActiveDataset();
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [sortCol, setSortCol] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [data, setData] = useState<PreviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
    setSearch("");
    setSearchDraft("");
    setSortCol("");
    setSortDir("asc");
  }, [dataset?.id]);

  useEffect(() => {
    if (!dataset) {
      setData(null);
      return;
    }
    let cancelled = false;
    setError(null);
    getPreview(dataset.id, { page, page_size: 50, search, sort_col: sortCol, sort_dir: sortDir })
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "加载预览失败");
      });
    return () => {
      cancelled = true;
    };
  }, [dataset, page, search, sortCol, sortDir]);

  const toggleSort = (col: string) => {
    if (sortCol === col) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortCol(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  if (loading) return <main className="px-8 py-8 text-sm text-muted">加载中…</main>;

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <PageHeader
        title="Data"
        zh="数据集 · 上传 / 预览 / 搜索 / 排序"
        actions={<DatasetToolbar />}
      />

      {error && <div className="mt-4"><ErrorBox message={error} /></div>}

      {!dataset ? (
        <div className="mt-4"><Empty>暂无数据集。上传文件或点击 Load Demo Dataset 开始。</Empty></div>
      ) : (
        <>
          <div className="mt-6">
            <StatBar>
              <Stat label="Observations" zh="观测数" value={data?.observations ?? dataset.observations} />
              <Stat label="Variables" zh="变量数" value={data?.columns.length ?? dataset.variables} />
              <Stat label="Missing Values" zh="缺失值" value={data?.missing_total ?? 0} />
              <Stat label="Rows Shown" zh="当前页行数" value={data?.rows.length ?? 0} />
            </StatBar>
          </div>

          <div className="mt-6 flex items-center gap-2">
            <input
              className="w-64 rounded border border-border bg-white px-3 py-1.5 text-[13px] outline-none focus:border-accent"
              placeholder="搜索所有列…（回车应用）"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSearch(searchDraft.trim());
                  setPage(1);
                }
              }}
            />
            <button
              className="rounded border border-border bg-white px-3 py-1.5 text-[13px] hover:border-accent hover:text-accent"
              onClick={() => {
                setSearch(searchDraft.trim());
                setPage(1);
              }}
            >
              搜索
            </button>
            {search && (
              <button
                className="rounded px-3 py-1.5 text-[13px] text-muted hover:text-foreground"
                onClick={() => {
                  setSearch("");
                  setSearchDraft("");
                  setPage(1);
                }}
              >
                清除搜索
              </button>
            )}
          </div>

          <div className="mt-4 overflow-x-auto rounded border border-border">
            {data ? (
              <table className="w-full min-w-max text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-panel">
                    {data.columns.map((c) => (
                      <th
                        key={c.name}
                        onClick={() => toggleSort(c.name)}
                        className="sticky top-0 z-10 cursor-pointer select-none whitespace-nowrap border-b border-border bg-panel px-4 py-2 text-left font-mono text-[11px] font-medium text-muted hover:text-foreground"
                      >
                        <span className="flex items-center gap-1.5">
                          {c.name}
                          <TypeBadge type={c.type} />
                          {sortCol === c.name && <span>{sortDir === "asc" ? "↑" : "↓"}</span>}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((row, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-0 hover:bg-black/[0.02]">
                      {data.columns.map((c) => (
                        <td key={c.name} className="max-w-[240px] truncate whitespace-nowrap px-4 py-1.5 tabular-nums">
                          {formatCell(row[c.name])}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {data.rows.length === 0 && (
                    <tr>
                      <td colSpan={data.columns.length} className="px-4 py-10 text-center text-muted">
                        无匹配数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <div className="px-6 py-10 text-center text-sm text-muted">加载中…</div>
            )}
          </div>

          {data && (
            <div className="mt-3 flex items-center justify-between text-[13px] text-muted">
              <span>
                第 {data.page} / {data.total_pages} 页 · 共 {data.total_rows} 行
              </span>
              <div className="flex gap-2">
                <button
                  className="rounded border border-border bg-white px-3 py-1 hover:border-accent hover:text-accent disabled:opacity-40"
                  disabled={data.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  上一页
                </button>
                <button
                  className="rounded border border-border bg-white px-3 py-1 hover:border-accent hover:text-accent disabled:opacity-40"
                  disabled={data.page >= data.total_pages}
                  onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
