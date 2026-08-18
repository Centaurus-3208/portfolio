"use client";

import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";

type BackendState = "checking" | "ok" | "error";

export default function BackendStatus() {
  const [state, setState] = useState<BackendState>("checking");

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/health`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setState(data.status === "ok" ? "ok" : "error");
      })
      .catch(() => {
        if (!cancelled) setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const config = {
    checking: { dot: "bg-zinc-400", text: "检查后端连接…" },
    ok: { dot: "bg-emerald-500", text: "Backend connected · v0.1.0" },
    error: { dot: "bg-red-500", text: "后端未启动 · 运行 backend 后重试" },
  }[state];

  return (
    <div className="flex items-center gap-2 text-[12px] text-muted">
      <span className={`h-2 w-2 rounded-full ${config.dot}`} />
      {config.text}
    </div>
  );
}
