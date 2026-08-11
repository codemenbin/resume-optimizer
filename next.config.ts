import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 原生模块配置（用于 better-sqlite3, pdf-parse）
  serverExternalPackages: ['better-sqlite3', 'pdf-parse'],
};

export default nextConfig;
