"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toPng, toSvg } from "html-to-image";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  ErrorBar,
  Line,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import DatasetToolbar from "@/components/dataset-toolbar";
import { Empty, ErrorBox, PageHeader } from "@/components/ui";
import { useActiveDataset } from "@/lib/dataset-context";
import {
  getFigureData,
  getModels,
  getOlsLine,
  getVariables,
  RegressionModelOut,
  Variable,
} from "@/lib/api";

type FigType = "histogram" | "scatter" | "timeseries" | "coefficient";

const TYPES: { key: FigType; label: string }[] = [
  { key: "histogram", label: "Histogram" },
  { key: "scatter", label: "Scatter Plot" },
  { key: "timeseries", label: "Time Series" },
  { key: "coefficient", label: "Coefficient Plot" },
];

const fieldCls =
  "w-full rounded border border-border bg-white px-3 py-1.5 text-[13px] outline-none focus:border-accent";
const labelCls = "mb-1 block font-mono text-[11px] uppercase tracking-widest text-faint";
const axisStyle = { fontFamily: "'Times New Roman',serif", fontSize: 12, fill: "#333" };

function binData(values: number[], bins = 20) {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const width = (max - min) / bins || 1;
  const counts = new Array(bins).fill(0);
  for (const v of values) {
    let idx = Math.floor((v - min) / width);
    if (idx === bins) idx = bins - 1;
    counts[idx] += 1;
  }
  return counts.map((count, i) => ({
    bin: (min + i * width).toFixed(2),
    count,
  }));
}

export default function FiguresPage() {
  const { dataset, loading } = useActiveDataset();
  const [figType, setFigType] = useState<FigType>("histogram");
  const [vars, setVars] = useState<Variable[]>([]);
  const [models, setModels] = useState<RegressionModelOut[]>([]);
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);

  // histogram / scatter / timeseries 配置
  const [histVar, setHistVar] = useState("");
  const [scatterX, setScatterX] = useState("");
  const [scatterY, setScatterY] = useState("");
  const [showOls, setShowOls] = useState(false);
  const [tsTime, setTsTime] = useState("");
  const [tsY, setTsY] = useState("");
  const [tsGroup, setTsGroup] = useState("");
  const [selectedModels, setSelectedModels] = useState<number[]>([]);

  // 计算结果
  const [histBins, setHistBins] = useState<{ bin: string; count: number }[]>([]);
  const [scatterRows, setScatterRows] = useState<Record<string, unknown>[]>([]);
  const [olsFit, setOlsFit] = useState<{ slope: number; intercept: number } | null>(null);
  const [tsRows, setTsRows] = useState<Record<string, unknown>[]>([]);
  const [tsGroups, setTsGroups] = useState<string[]>([]);
  const [coefData, setCoefData] = useState<Record<string, unknown>[]>([]);
  const [coefModels, setCoefModels] = useState<RegressionModelOut[]>([]);

  useEffect(() => {
    if (!dataset) {
      setVars([]);
      return;
    }
    getVariables(dataset.id).then(setVars).catch(() => {});
  }, [dataset?.id]);

  useEffect(() => {
    getModels().then(setModels).catch(() => {});
  }, []);

  const numericVars = vars.filter((v) => v.type === "numeric").map((v) => v.name);
  const allVars = vars.map((v) => v.name);

  const buildHistogram = useCallback(async () => {
    if (!dataset || !histVar) return;
    setBusy(true);
    setError(null);
    try {
      const res = await getFigureData(dataset.id, [histVar]);
      setHistBins(
        binData(
          res.rows.map((r) => Number(r[histVar])).filter((v) => Number.isFinite(v)),
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载数据失败");
    } finally {
      setBusy(false);
    }
  }, [dataset, histVar]);

  const buildScatter = useCallback(async () => {
    if (!dataset || !scatterX || !scatterY) return;
    setBusy(true);
    setError(null);
    try {
      const res = await getFigureData(dataset.id, [scatterX, scatterY], 1000);
      setScatterRows(res.rows.map((r) => ({ x: Number(r[scatterX]), y: Number(r[scatterY]) })));
      if (showOls) {
        const line = await getOlsLine(dataset.id, scatterX, scatterY);
        setOlsFit({ slope: line.slope, intercept: line.intercept });
      } else {
        setOlsFit(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载数据失败");
    } finally {
      setBusy(false);
    }
  }, [dataset, scatterX, scatterY, showOls]);

  const buildTimeSeries = useCallback(async () => {
    if (!dataset || !tsTime || !tsY) return;
    setBusy(true);
    setError(null);
    try {
      const vars_ = [tsTime, tsY, ...(tsGroup ? [tsGroup] : [])];
      const res = await getFigureData(dataset.id, vars_, 2000);
      const rows = res.rows.map((r) => ({ time: String(r[tsTime]), y: Number(r[tsY]), group: r[tsGroup] ? String(r[tsGroup]) : "" }));
      setTsRows(rows);
      setTsGroups([...new Set(rows.map((r) => r.group))].filter(Boolean));
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载数据失败");
    } finally {
      setBusy(false);
    }
  }, [dataset, tsTime, tsY, tsGroup]);

  const buildCoefficient = useCallback(() => {
    if (selectedModels.length === 0) return;
    setError(null);
    const chosen = models.filter((m) => selectedModels.includes(m.id));
    setCoefModels(chosen);
    // 行 = 非 const 变量的并集；列 = 每个模型
    const variables: string[] = [];
    for (const m of chosen) {
      for (const r of m.results) {
        if (r.variable === "const") continue;
        if (!variables.includes(r.variable)) variables.push(r.variable);
      }
    }
    const rows = variables.map((variable) => {
      const row: Record<string, unknown> = { name: variable };
      for (const m of chosen) {
        const r = m.results.find((x) => x.variable === variable);
        if (r) {
          row[m.name] = r.coefficient;
          row[`${m.name} ci`] = [r.ci_lower ?? 0, r.ci_upper ?? 0];
        }
      }
      return row;
    });
    setCoefData(rows);
  }, [selectedModels, models]);

  const renderFigure = () => {
    if (figType === "histogram") {
      if (histBins.length === 0) return <Empty>选择变量并生成。</Empty>;
      return (
        <ResponsiveContainer width="100%" height={360}>
          <BarChart data={histBins} margin={{ top: 12, right: 16, bottom: 8, left: 8 }}>
            <CartesianGrid stroke="#ddd" strokeDasharray="3 3" />
            <XAxis dataKey="bin" tick={axisStyle} tickLine={false} axisLine={{ stroke: "#333" }} />
            <YAxis tick={axisStyle} tickLine={false} axisLine={{ stroke: "#333" }} />
            <Tooltip />
            <Bar dataKey="count" fill="#4a4a4a" />
          </BarChart>
        </ResponsiveContainer>
      );
    }
    if (figType === "scatter") {
      if (scatterRows.length === 0) return <Empty>选择 X / Y 并生成。</Empty>;
      return (
        <ResponsiveContainer width="100%" height={360}>
          <ComposedChart data={scatterRows} margin={{ top: 12, right: 16, bottom: 8, left: 8 }}>
            <CartesianGrid stroke="#ddd" strokeDasharray="3 3" />
            <XAxis dataKey="x" type="number" tick={axisStyle} tickLine={false} axisLine={{ stroke: "#333" }} name="x" />
            <YAxis dataKey="y" tick={axisStyle} tickLine={false} axisLine={{ stroke: "#333" }} />
            <Tooltip />
            <Scatter dataKey="y" fill="#333" isAnimationActive={false} />
            {olsFit && (
              <Line
                dataKey="fit"
                stroke="#000"
                strokeWidth={1.5}
                dot={false}
                isAnimationActive={false}
                data={scatterRows.map((r) => ({ x: Number(r.x), fit: olsFit.intercept + olsFit.slope * Number(r.x) }))}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      );
    }
    if (figType === "timeseries") {
      if (tsRows.length === 0) return <Empty>选择 Time / Y 并生成。</Empty>;
      return (
        <ResponsiveContainer width="100%" height={360}>
          <ComposedChart data={tsRows} margin={{ top: 12, right: 16, bottom: 8, left: 8 }}>
            <CartesianGrid stroke="#ddd" strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={axisStyle} tickLine={false} axisLine={{ stroke: "#333" }} />
            <YAxis tick={axisStyle} tickLine={false} axisLine={{ stroke: "#333" }} />
            <Tooltip />
            {tsGroups.length > 0
              ? tsGroups.map((g) => (
                  <Line key={g} dataKey="y" name={g} stroke="#333" dot={false} strokeWidth={1.2} data={tsRows.filter((r) => r.group === g)} />
                ))
              : <Line dataKey="y" stroke="#333" dot={false} strokeWidth={1.5} />}
          </ComposedChart>
        </ResponsiveContainer>
      );
    }
    // coefficient plot
    if (coefData.length === 0) return <Empty>选择一个或多个模型并生成。</Empty>;
    return (
      <ResponsiveContainer width="100%" height={Math.max(240, coefData.length * 60)}>
        <ComposedChart data={coefData} layout="vertical" margin={{ top: 12, right: 24, bottom: 8, left: 24 }}>
          <CartesianGrid stroke="#ddd" strokeDasharray="3 3" />
          <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={{ stroke: "#333" }} />
          <YAxis type="category" dataKey="name" tick={axisStyle} tickLine={false} axisLine={{ stroke: "#333" }} width={90} />
          <Tooltip />
          {coefModels.map((m) => (
            <Bar key={m.id} dataKey={m.name} fill="#4a4a4a" barSize={12}>
              <ErrorBar dataKey={`${m.name} ci`} width={4} strokeWidth={1.2} stroke="#000" direction="x" />
            </Bar>
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    );
  };

  const exportPng = async () => {
    if (!chartRef.current) return;
    const dataUrl = await toPng(chartRef.current, { pixelRatio: 300 / 96, backgroundColor: "#ffffff" });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `figure_${figType}.png`;
    a.click();
  };

  const exportSvg = async () => {
    if (!chartRef.current) return;
    const dataUrl = await toSvg(chartRef.current, { backgroundColor: "#ffffff" });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `figure_${figType}.svg`;
    a.click();
  };

  if (loading) return <main className="px-8 py-8 text-sm text-muted">加载中…</main>;

  return (
    <div className="mx-auto max-w-7xl px-8 py-8">
      <PageHeader title="Figures" zh="图形实验室 · 论文风格" actions={<DatasetToolbar />} />

      {error && <div className="mt-4"><ErrorBox message={error} /></div>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1 rounded border border-border p-1">
            {TYPES.map((t) => (
              <button
                key={t.key}
                onClick={() => setFigType(t.key)}
                className={`flex-1 rounded px-2 py-1.5 text-[12px] ${
                  figType === t.key ? "bg-accent/10 font-medium text-accent" : "text-muted hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {figType === "histogram" && (
            <div className="rounded border border-border p-4">
              <div className={labelCls}>Variable</div>
              <select className={fieldCls} value={histVar} onChange={(e) => setHistVar(e.target.value)}>
                <option value="">选择变量</option>
                {numericVars.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <button className="mt-3 w-full rounded bg-accent px-4 py-2 text-sm text-white hover:bg-accent-hover" disabled={!histVar || busy} onClick={buildHistogram}>
                生成 Histogram
              </button>
            </div>
          )}

          {figType === "scatter" && (
            <div className="rounded border border-border p-4">
              <div className="mb-3">
                <div className={labelCls}>X Variable</div>
                <select className={fieldCls} value={scatterX} onChange={(e) => setScatterX(e.target.value)}>
                  <option value="">选择 X</option>
                  {numericVars.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <div className="mb-3">
                <div className={labelCls}>Y Variable</div>
                <select className={fieldCls} value={scatterY} onChange={(e) => setScatterY(e.target.value)}>
                  <option value="">选择 Y</option>
                  {numericVars.filter((v) => v !== scatterX).map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-1.5 text-[13px]">
                <input type="checkbox" checked={showOls} onChange={(e) => setShowOls(e.target.checked)} />
                OLS fitted line
              </label>
              <button className="mt-3 w-full rounded bg-accent px-4 py-2 text-sm text-white hover:bg-accent-hover" disabled={!scatterX || !scatterY || busy} onClick={buildScatter}>
                生成 Scatter
              </button>
            </div>
          )}

          {figType === "timeseries" && (
            <div className="rounded border border-border p-4">
              <div className="mb-3">
                <div className={labelCls}>Time Variable</div>
                <select className={fieldCls} value={tsTime} onChange={(e) => setTsTime(e.target.value)}>
                  <option value="">选择时间变量</option>
                  {allVars.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <div className="mb-3">
                <div className={labelCls}>Y Variable</div>
                <select className={fieldCls} value={tsY} onChange={(e) => setTsY(e.target.value)}>
                  <option value="">选择 Y</option>
                  {numericVars.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <div className="mb-3">
                <div className={labelCls}>Group / Entity（可选）</div>
                <select className={fieldCls} value={tsGroup} onChange={(e) => setTsGroup(e.target.value)}>
                  <option value="">不分线</option>
                  {allVars.filter((v) => v !== tsTime && v !== tsY).map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <button className="mt-1 w-full rounded bg-accent px-4 py-2 text-sm text-white hover:bg-accent-hover" disabled={!tsTime || !tsY || busy} onClick={buildTimeSeries}>
                生成 Time Series
              </button>
            </div>
          )}

          {figType === "coefficient" && (
            <div className="rounded border border-border p-4">
              <div className={labelCls}>Regression Models</div>
              <div className="max-h-56 space-y-1 overflow-y-auto">
                {models.length === 0 && <p className="text-[12px] text-faint">暂无已保存模型。</p>}
                {models.map((m) => {
                  const on = selectedModels.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      onClick={() =>
                        setSelectedModels((list) =>
                          list.includes(m.id) ? list.filter((x) => x !== m.id) : [...list, m.id]
                        )
                      }
                      className={`flex w-full items-center justify-between rounded border px-3 py-1.5 text-left text-[13px] ${
                        on ? "border-accent bg-accent/10 text-accent" : "border-border text-muted hover:border-accent"
                      }`}
                    >
                      <span>{m.name}</span>
                      <span className="font-mono text-[11px] text-faint">{m.model_type === "fixed_effects" ? "FE" : "OLS"}</span>
                    </button>
                  );
                })}
              </div>
              <button className="mt-3 w-full rounded bg-accent px-4 py-2 text-sm text-white hover:bg-accent-hover" disabled={selectedModels.length === 0} onClick={buildCoefficient}>
                生成 Coefficient Plot
              </button>
            </div>
          )}

          <div className="rounded border border-border p-4">
            <div className={labelCls}>Export Figure</div>
            <div className="flex gap-2">
              <button className="flex-1 rounded border border-border bg-white px-3 py-1.5 text-[13px] hover:border-accent hover:text-accent" onClick={exportPng}>
                PNG (300 DPI)
              </button>
              <button className="flex-1 rounded border border-border bg-white px-3 py-1.5 text-[13px] hover:border-accent hover:text-accent" onClick={exportSvg}>
                SVG
              </button>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div ref={chartRef} className="rounded border border-border bg-white p-6">
            {renderFigure()}
          </div>
        </div>
      </div>
    </div>
  );
}
