import type { ReactNode } from "react";

export function TypeBadge({ type }: { type: string }) {
  return (
    <span className="inline-block rounded border border-border bg-panel px-1.5 py-0.5 font-mono text-[10px] text-muted">
      {type}
    </span>
  );
}

export function Stat({
  label,
  zh,
  value,
}: {
  label: string;
  zh?: string;
  value: ReactNode;
}) {
  return (
    <div className="bg-white px-5 py-4">
      <div className="text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
      <div className="mt-1 text-[12px] text-muted">
        {label}
        {zh && <span className="ml-1.5 font-mono text-[10px] text-faint">{zh}</span>}
      </div>
    </div>
  );
}

export function StatBar({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded border border-border bg-border sm:grid-cols-3 lg:grid-cols-4">
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  zh,
  actions,
}: {
  title: string;
  zh: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-6">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-faint">
          Econometrics Lab
        </div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted">{zh}</p>
      </div>
      {actions}
    </header>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      {message}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="px-6 py-12 text-center text-sm text-muted">{children}</div>
  );
}
