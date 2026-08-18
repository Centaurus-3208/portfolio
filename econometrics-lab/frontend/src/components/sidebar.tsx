"use client";

import { usePathname } from "next/navigation";

const NAV = [
  { key: "overview", label: "Overview", zh: "总览", href: "/", enabled: true },
  { key: "data", label: "Data", zh: "数据", href: "/data", enabled: true },
  { key: "variables", label: "Variables", zh: "变量", href: "/variables", enabled: true },
  { key: "descriptive", label: "Descriptive Statistics", zh: "描述统计", enabled: false },
  { key: "correlation", label: "Correlation", zh: "相关性", enabled: false },
  { key: "regression", label: "Regression", zh: "回归", href: "/regression", enabled: true },
  { key: "results", label: "Results", zh: "结果", enabled: false },
  { key: "tables", label: "Tables", zh: "表格", href: "/tables", enabled: true },
  { key: "figures", label: "Figures", zh: "图形", href: "/figures", enabled: true },
  { key: "export", label: "Export", zh: "导出", href: "/export", enabled: true },
  { key: "settings", label: "Settings", zh: "设置", enabled: false },
];

function isActive(pathname: string, key: string): boolean {
  if (key === "overview") return pathname === "/";
  if (key === "data") return pathname.startsWith("/data");
  if (key === "variables") return pathname.startsWith("/variables");
  if (key === "regression") return pathname.startsWith("/regression");
  if (key === "tables") return pathname.startsWith("/tables");
  if (key === "figures") return pathname.startsWith("/figures");
  if (key === "export") return pathname.startsWith("/export");
  return false;
}

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="border-b border-border px-5 py-4">
        <div className="text-sm font-semibold tracking-tight">Econometrics Lab</div>
        <div className="text-[11px] text-faint">Empirical Research Platform</div>
      </div>
      <nav className="flex-1 overflow-y-auto py-3">
        {NAV.map((item) => {
          const active = item.enabled && isActive(pathname, item.key);
          return item.enabled ? (
            <a
              key={item.key}
              href={item.href}
              className={`flex items-center justify-between px-5 py-2 text-[13px] ${
                active
                  ? "bg-accent/10 font-medium text-accent"
                  : "text-foreground hover:bg-black/[0.03]"
              }`}
            >
              <span>{item.label}</span>
              <span className="font-mono text-[10px] text-faint">{item.zh}</span>
            </a>
          ) : (
            <div
              key={item.key}
              className="flex cursor-not-allowed items-center justify-between px-5 py-2 text-[13px] text-faint"
              title={`${item.label} · 待开发`}
            >
              <span>{item.label}</span>
              <span className="font-mono text-[10px]">Phase+</span>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-border px-5 py-3">
        <div className="text-[11px] text-faint">SQLite · Local Research Tool</div>
      </div>
    </aside>
  );
}
