"use client";

import { useEffect, useMemo, useState } from "react";
import DatasetToolbar from "@/components/dataset-toolbar";
import { Empty, ErrorBox, PageHeader } from "@/components/ui";
import { getVariables, runFixedEffects, runOLS, RegressionRun, Variable } from "@/lib/api";
import { useActiveDataset } from "@/lib/dataset-context";

const SE_OPTIONS = [
  { value: "conventional", label: "Conventional" },
  { value: "hc1", label: "HC1 Robust" },
  { value: "hc3", label: "HC3 Robust" },
  { value: "clustered", label: "Clustered" },
];

const RUN_STAGES = [
  "Preparing data...",
  "Running econometric model...",
  "Calculating statistics...",
  "Formatting results...",
];

const fieldCls =
  "w-full rounded border border-border bg-white px-3 py-1.5 text-[13px] outline-none focus:border-accent";
const labelCls = "mb-1 block font-mono text-[11px] uppercase tracking-widest text-faint";
const panelCls = "rounded border border-border p-4";

function CheckGroup({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div>
      <div className={labelCls}>{title}</div>
      <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
        {options.length === 0 && <span className="text-[12px] text-faint">无可用变量</span>}
        {options.map((v) => {
          const on = selected.includes(v);
          return (
            <button
              key={v}
              type="button"
              onClick={() => onToggle(v)}
              className={`rounded border px-2 py-0.5 font-mono text-[12px] ${
                on
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border text-muted hover:border-accent"
              }`}
            >
              {v}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function num(v: number | null | undefined, digits = 3): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  return v.toFixed(digits);
}

export default function RegressionPage() {
  const { dataset, loading } = useActiveDataset();
  const [vars, setVars] = useState<Variable[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<RegressionRun | null>(null);

  const [name, setName] = useState("");
  const [modelType, setModelType] = useState<"ols" | "fixed_effects">("ols");
  const [dependent, setDependent] = useState("");
  const [independents, setIndependents] = useState<string[]>([]);
  const [controls, setControls] = useState<string[]>([]);
  const [entityVar, setEntityVar] = useState("");
  const [timeVar, setTimeVar] = useState("");
  const [feEntity, setFeEntity] = useState(true);
  const [feTime, setFeTime] = useState(false);
  const [se, setSe] = useState("conventional");
  const [cluster, setCluster] = useState("");

  useEffect(() => {
    if (!dataset) {
      setVars([]);
      return;
    }
    let cancelled = false;
    getVariables(dataset.id)
      .then((v) => {
        if (cancelled) return;
        setVars(v);
        // 默认从变量字典角色预填 Entity/Time
        const entity = v.find((x) => x.role === "entity_id");
        const time = v.find((x) => x.role === "time");
        if (entity && !entityVar) setEntityVar(entity.name);
        if (time && !timeVar) setTimeVar(time.name);
        // 默认依赖变量：第一个数值变量
        const numeric = v.filter((x) => x.type === "numeric").map((x) => x.name);
        if (!dependent && numeric.length) setDependent(numeric[0]);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "加载变量失败");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?.id]);

  const numericVars = useMemo(
    () => vars.filter((v) => v.type === "numeric").map((v) => v.name),
    [vars],
  );
  const allVars = useMemo(() => vars.map((v) => v.name), [vars]);

  const toggle = (list: string[], setList: (x: string[]) => void, v: string) => {
    setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  };

  // 分步加载状态：运行期间依次显示处理阶段，避免页面看起来无响应
  useEffect(() => {
    if (!running) return;
    setStage(0);
    const t = setInterval(() => setStage((s) => Math.min(s + 1, RUN_STAGES.length - 1)), 700);
    return () => clearInterval(t);
  }, [running]);

  const run = async () => {
    if (!dataset) return;
    setError(null);
    setRunning(true);
    setResult(null);
    const effects = modelType === "fixed_effects" ? [...(feEntity ? ["entity"] : []), ...(feTime ? ["time"] : [])] : [];
    try {
      const res =
        modelType === "ols"
          ? await runOLS({
              dataset_id: dataset.id,
              name: name || "OLS",
              dependent,
              independents,
              controls,
              se,
              cluster: se === "clustered" ? cluster || null : null,
            })
          : await runFixedEffects({
              dataset_id: dataset.id,
              name: name || "Fixed Effects",
              dependent,
              independents,
              controls,
              entity_variable: entityVar,
              time_variable: timeVar,
              effects,
              cluster: se === "clustered" ? cluster || null : null,
            });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "回归失败");
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <main className="px-8 py-8 text-sm text-muted">加载中…</main>;

  const canRun =
    dataset && dependent && independents.length > 0 &&
    (modelType === "ols" || (entityVar && timeVar && (feEntity || feTime)));

  return (
    <div className="mx-auto max-w-7xl px-8 py-8">
      <PageHeader title="Regression" zh="回归 · 配置模型并运行" actions={<DatasetToolbar />} />

      {!dataset ? (
        <div className="mt-4"><Empty>暂无数据集，请先加载数据。</Empty></div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* 左：模型配置 */}
          <div className="space-y-4">
            <div className={panelCls}>
              <div className={labelCls}>Model</div>
              <input
                className={fieldCls}
                placeholder="模型名称（可选）"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <div className="mt-3">
                <div className={labelCls}>Model Type</div>
                <select className={fieldCls} value={modelType} onChange={(e) => setModelType(e.target.value as "ols" | "fixed_effects")}>
                  <option value="ols">OLS</option>
                  <option value="fixed_effects">Fixed Effects</option>
                </select>
              </div>
            </div>

            <div className={panelCls}>
              <div className="mb-3">
                <div className={labelCls}>Dependent Variable</div>
                <select className={fieldCls} value={dependent} onChange={(e) => setDependent(e.target.value)}>
                  {numericVars.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
              <CheckGroup
                title="Independent Variables"
                options={numericVars.filter((v) => v !== dependent)}
                selected={independents}
                onToggle={(v) => toggle(independents, setIndependents, v)}
              />
              <div className="mt-3">
                <CheckGroup
                  title="Controls"
                  options={numericVars.filter((v) => v !== dependent && !independents.includes(v))}
                  selected={controls}
                  onToggle={(v) => toggle(controls, setControls, v)}
                />
              </div>
            </div>

            {modelType === "fixed_effects" && (
              <div className={panelCls}>
                <div className={labelCls}>Fixed Effects</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className={labelCls}>Entity Variable</div>
                    <select className={fieldCls} value={entityVar} onChange={(e) => setEntityVar(e.target.value)}>
                      {allVars.map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className={labelCls}>Time Variable</div>
                    <select className={fieldCls} value={timeVar} onChange={(e) => setTimeVar(e.target.value)}>
                      {allVars.map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mt-3 flex gap-4">
                  <label className="flex items-center gap-1.5 text-[13px]">
                    <input type="checkbox" checked={feEntity} onChange={(e) => setFeEntity(e.target.checked)} />
                    Entity FE
                  </label>
                  <label className="flex items-center gap-1.5 text-[13px]">
                    <input type="checkbox" checked={feTime} onChange={(e) => setFeTime(e.target.checked)} />
                    Time FE
                  </label>
                </div>
              </div>
            )}

            <div className={panelCls}>
              <div className={labelCls}>Standard Errors</div>
              <select className={fieldCls} value={se} onChange={(e) => setSe(e.target.value)}>
                {SE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              {se === "clustered" && (
                <div className="mt-3">
                  <div className={labelCls}>Cluster Variable</div>
                  <select className={fieldCls} value={cluster} onChange={(e) => setCluster(e.target.value)}>
                    <option value="">选择聚类变量</option>
                    {allVars.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                </div>
              )}
              <button
                className="mt-4 w-full rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
                disabled={!canRun || running}
                onClick={run}
              >
                {running ? "运行中…" : "Run Regression"}
              </button>
            </div>
          </div>

          {/* 右：结果预览 */}
          <div className="min-w-0">
            {error && <ErrorBox message={error} />}
            {running && (
              <div className="rounded border border-dashed border-border px-6 py-12 text-center">
                <div className="font-mono text-[14px] text-foreground">{RUN_STAGES[stage]}</div>
                <div className="mt-2 font-mono text-[11px] text-faint">
                  {stage + 1} / {RUN_STAGES.length}
                </div>
              </div>
            )}
            {!result && !error && !running && (
              <div className="rounded border border-dashed border-border">
                <Empty>
                  No regression results yet.
                  <br />
                  Configure a model on the left and run your first regression.
                </Empty>
              </div>
            )}
            {result && <RegressionResultView result={result} />}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryStrip({ result }: { result: RegressionRun }) {
  const isFE = result.model_type === "fixed_effects";
  const items = [
    { label: "Model", value: result.name ?? (isFE ? "Fixed Effects" : "OLS") },
    { label: "Dependent Variable", value: result.dependent_variable },
    { label: "N", value: String(result.observations) },
    { label: isFE ? "Within R²" : "R²", value: num(isFE ? result.within_r_squared : result.r_squared) },
    { label: "SE Type", value: result.standard_error_type?.toUpperCase() ?? "—" },
    { label: "Fixed Effects", value: isFE ? (result.effects?.join(" + ") ?? "—") : "None" },
  ];
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
      {items.map((it) => (
        <div key={it.label} className="bg-white px-4 py-3">
          <div className="font-mono text-[10px] uppercase tracking-widest text-faint">{it.label}</div>
          <div className="mt-0.5 truncate text-sm font-medium">{it.value}</div>
        </div>
      ))}
    </div>
  );
}

function RegressionResultView({ result }: { result: RegressionRun }) {
  const isFE = result.model_type === "fixed_effects";
  return (
    <div className="space-y-4">
      <SummaryStrip result={result} />
      <div className="rounded border border-border">
        <div className="border-b border-border px-5 py-3">
          <span className="font-mono text-[11px] uppercase tracking-widest text-faint">Regression Results</span>
          <span className="ml-2 text-[12px] text-muted">
            {isFE ? "Fixed Effects" : "OLS"} · {result.dependent_variable}
          </span>
        </div>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-border bg-panel font-mono text-[11px] text-muted">
              <th className="px-4 py-2 text-left font-medium">Variable</th>
              <th className="px-4 py-2 text-right font-medium">Coefficient</th>
              <th className="px-4 py-2 text-right font-medium">Std. Error</th>
              <th className="px-4 py-2 text-right font-medium">t-stat</th>
              <th className="px-4 py-2 text-right font-medium">p-value</th>
              <th className="px-4 py-2 text-center font-medium">Sig</th>
              <th className="px-4 py-2 text-right font-medium">95% CI</th>
            </tr>
          </thead>
          <tbody>
            {result.coefficients.map((c) => (
              <tr key={c.name} className="border-b border-border/50 last:border-0">
                <td className="whitespace-nowrap px-4 py-1.5 font-mono">
                  {c.name === "const" ? "Constant" : c.name}
                </td>
                <td className="px-4 py-1.5 text-right tabular-nums">{num(c.coefficient)}</td>
                <td className="px-4 py-1.5 text-right tabular-nums">{num(c.std_error)}</td>
                <td className="px-4 py-1.5 text-right tabular-nums">{num(c.t_stat)}</td>
                <td className="px-4 py-1.5 text-right tabular-nums">{num(c.p_value)}</td>
                <td className="px-4 py-1.5 text-center text-accent">{c.significance}</td>
                <td className="px-4 py-1.5 text-right tabular-nums">
                  {num(c.ci_lower)} , {num(c.ci_upper)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded border border-border">
        <div className="border-b border-border px-5 py-3">
          <span className="font-mono text-[11px] uppercase tracking-widest text-faint">Model Summary</span>
        </div>
        <div className="grid grid-cols-3 gap-px bg-border sm:grid-cols-4 lg:grid-cols-6">
          <Summary label="N" value={String(result.observations)} />
          <Summary label="R²" value={num(result.r_squared)} />
          {isFE ? (
            <>
              <Summary label="Within R²" value={num(result.within_r_squared)} />
              <Summary label="Entities" value={String(result.entities ?? "—")} />
              <Summary label="Entity FE" value={result.effects?.includes("entity") ? "Yes" : "No"} />
              <Summary label="Time FE" value={result.effects?.includes("time") ? "Yes" : "No"} />
            </>
          ) : (
            <>
              <Summary label="Adj R²" value={num(result.adjusted_r_squared)} />
              <Summary label="F-stat" value={num(result.f_statistic, 2)} />
              <Summary label="SE" value={result.standard_error_type?.toUpperCase() ?? "—"} />
              <Summary label="Cluster" value={result.cluster_variable ?? "—"} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white px-4 py-3">
      <div className="font-mono text-[10px] uppercase tracking-widest text-faint">{label}</div>
      <div className="mt-0.5 truncate text-sm tabular-nums">{value}</div>
    </div>
  );
}
