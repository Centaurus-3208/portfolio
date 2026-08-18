"use client";

import { useState } from "react";
import { api } from "@/lib/api";

export default function DemoProjectButton() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const res = await api<{ message: string }>("/api/projects/demo", { method: "POST" });
      setMsg(res.message ?? "Demo project loaded.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "加载演示项目失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="text-right">
      <button
        onClick={load}
        disabled={busy}
        className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-50"
      >
        {busy ? "加载中…" : "Load Demo Project"}
      </button>
      {msg && <div className="mt-1.5 text-[12px] text-emerald-600">{msg}</div>}
      {error && <div className="mt-1.5 text-[12px] text-red-600">{error}</div>}
    </div>
  );
}
