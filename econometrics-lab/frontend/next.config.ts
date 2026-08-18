import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 纯静态导出：Netlify 直接托管 out/ 产物。
  // 前端通过 NEXT_PUBLIC_BACKEND_URL 直连部署后的 FastAPI（开发环境不设置时走本地）。
  output: "export",
  // 允许从本机 127.0.0.1 / localhost 访问 dev server（否则 HMR 会被拦）
  allowedDevOrigins: ["127.0.0.1", "localhost"],
};

export default nextConfig;
