import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node", "unpdf"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
