import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["muhammara"],
  output: "export",
  basePath: "/DasariPDF",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
