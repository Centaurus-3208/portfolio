import BackendStatus from "@/components/backend-status";
import DemoProjectButton from "@/components/demo-project-button";

const STATS = [
  { label: "Dataset", zh: "观测数", value: "3,216" },
  { label: "Variables", zh: "变量数", value: "27" },
  { label: "Years", zh: "年份跨度", value: "2012–2024" },
  { label: "Models", zh: "模型", value: "8" },
  { label: "Tables", zh: "表格", value: "5" },
  { label: "Figures", zh: "图形", value: "3" },
];

const RECENT_MODELS = ["Baseline OLS", "Fixed Effects", "Two-way Fixed Effects"];

export default function OverviewPage() {
  return (
    <div className="mx-auto max-w-5xl px-8 py-8">
      <header className="flex items-start justify-between border-b border-border pb-6">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-faint">
            Research Project
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Population Mobility and Regional Digital Transformation
          </h1>
          <p className="mt-1 text-sm text-muted">人口流动与区域数字化转型</p>
        </div>
        <div className="flex flex-col items-end gap-3">
          <BackendStatus />
          <DemoProjectButton />
        </div>
      </header>

      <section className="mt-6">
        <h2 className="mb-3 font-mono text-[11px] uppercase tracking-widest text-faint">
          Dashboard
        </h2>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
          {STATS.map((s) => (
            <div key={s.label} className="bg-white px-5 py-4">
              <div className="text-2xl font-semibold tabular-nums tracking-tight">
                {s.value}
              </div>
              <div className="mt-1 text-[12px] text-muted">
                {s.label}
                <span className="ml-1.5 font-mono text-[10px] text-faint">
                  {s.zh}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-mono text-[11px] uppercase tracking-widest text-faint">
          Recent Models
        </h2>
        <div className="divide-y divide-border rounded border border-border">
          {RECENT_MODELS.map((m) => (
            <div
              key={m}
              className="flex items-center justify-between px-5 py-3 text-sm"
            >
              <span>{m}</span>
              <span className="font-mono text-[11px] text-faint">Phase 8+</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
