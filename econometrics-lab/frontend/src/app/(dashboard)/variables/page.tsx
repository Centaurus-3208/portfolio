"use client";

import { useEffect, useState } from "react";
import DatasetToolbar from "@/components/dataset-toolbar";
import { Empty, ErrorBox, PageHeader, TypeBadge } from "@/components/ui";
import {
  getPanel,
  getVariables,
  PanelData,
  updateVariable,
  Variable,
  VARIABLE_ROLES,
} from "@/lib/api";
import { useActiveDataset } from "@/lib/dataset-context";

const inputCls =
  "w-full rounded border border-transparent bg-transparent px-2 py-1 text-[13px] outline-none hover:border-border focus:border-accent";

const selectCls =
  "w-full rounded border border-border bg-white px-2 py-1 text-[13px] outline-none focus:border-accent";

export default function VariablesPage() {
  const { dataset, loading } = useActiveDataset();
  const [vars, setVars] = useState<Variable[]>([]);
  const [panel, setPanel] = useState<PanelData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dataset) {
      setVars([]);
      setPanel(null);
      return;
    }
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const [v, p] = await Promise.all([getVariables(dataset.id), getPanel(dataset.id)]);
        if (!cancelled) {
          setVars(v);
          setPanel(p);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "加载变量失败");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dataset?.id]);

  const setField = (id: number, field: "label" | "role" | "description", value: string) => {
    setVars((vs) => vs.map((v) => (v.id === id ? { ...v, [field]: value } : v)));
  };

  const persist = async (id: number, patch: Partial<Pick<Variable, "label" | "role" | "description">>) => {
    if (!dataset) return;
    try {
      const updated = await updateVariable(id, patch);
      setVars((vs) => vs.map((v) => (v.id === id ? updated : v)));
      if (patch.role) {
        const p = await getPanel(dataset.id);
        setPanel(p);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    }
  };

  if (loading) return <main className="px-8 py-8 text-sm text-muted">加载中…</main>;

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <PageHeader title="Variable Dictionary" zh="变量字典 · 编辑标签 / 角色 / 描述" actions={<DatasetToolbar />} />

      {error && <div className="mt-4"><ErrorBox message={error} /></div>}

      {!dataset ? (
        <div className="mt-4"><Empty>暂无数据集。</Empty></div>
      ) : (
        <div className="mt-6 space-y-6">
          <section className="rounded border border-border">
            <div className="border-b border-border px-5 py-3">
              <span className="font-mono text-[11px] uppercase tracking-widest text-faint">Variables</span>
              <span className="ml-2 text-[12px] text-muted">把某个变量设为 Entity ID、另一个设为 Time，可启用面板检测</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-max text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-panel text-left font-mono text-[11px] text-muted">
                    <th className="px-4 py-2 font-medium">Name</th>
                    <th className="px-4 py-2 font-medium">Label</th>
                    <th className="px-4 py-2 font-medium">Type</th>
                    <th className="px-4 py-2 font-medium">Role</th>
                    <th className="px-4 py-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {vars.map((v) => (
                    <tr key={v.id} className="border-b border-border/50 last:border-0 hover:bg-black/[0.02]">
                      <td className="whitespace-nowrap px-4 py-1.5 font-mono text-foreground">{v.name}</td>
                      <td className="min-w-[180px] px-2 py-1.5">
                        <input
                          className={inputCls}
                          value={v.label}
                          onChange={(e) => setField(v.id, "label", e.target.value)}
                          onBlur={() => persist(v.id, { label: v.label })}
                          placeholder="编辑标签"
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-1.5"><TypeBadge type={v.type} /></td>
                      <td className="min-w-[150px] px-2 py-1.5">
                        <select
                          className={selectCls}
                          value={v.role}
                          onChange={(e) => {
                            const role = e.target.value;
                            setField(v.id, "role", role);
                            void persist(v.id, { role });
                          }}
                        >
                          {VARIABLE_ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label} · {r.zh}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="min-w-[200px] px-2 py-1.5">
                        <input
                          className={inputCls}
                          value={v.description}
                          onChange={(e) => setField(v.id, "description", e.target.value)}
                          onBlur={() => persist(v.id, { description: v.description })}
                          placeholder="编辑描述"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded border border-border">
            <div className="border-b border-border px-5 py-3">
              <span className="font-mono text-[11px] uppercase tracking-widest text-faint">Panel Structure</span>
              <span className="ml-2 text-[12px] text-muted">面板数据检测</span>
            </div>
            <div className="p-5">
              {panel?.ready ? (
                <>
                  <div className="text-lg font-semibold tracking-tight">{panel.structure}</div>
                  <div className={`mt-1 text-sm ${panel.balanced ? "text-emerald-600" : "text-red-600"}`}>
                    {panel.panel_type}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-4 text-[13px]">
                    <div>
                      <div className="font-mono text-[11px] text-faint">ENTITY</div>
                      <div className="mt-0.5">{panel.entity_variable}</div>
                    </div>
                    <div>
                      <div className="font-mono text-[11px] text-faint">TIME</div>
                      <div className="mt-0.5">{panel.time_variable}</div>
                    </div>
                    <div>
                      <div className="font-mono text-[11px] text-faint">DUP ENTITY-TIME</div>
                      <div className="mt-0.5">{panel.duplicate_entity_time}</div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-4 text-[13px]">
                    <div>
                      <div className="font-mono text-[11px] text-faint">ENTITIES</div>
                      <div className="mt-0.5">{panel.n_entities}</div>
                    </div>
                    <div>
                      <div className="font-mono text-[11px] text-faint">PERIODS</div>
                      <div className="mt-0.5">{panel.n_periods}</div>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">{panel?.message ?? "加载面板信息…"}</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
