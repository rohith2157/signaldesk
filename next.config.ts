import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@huggingface/transformers", "onnxruntime-node", "unpdf"],
  outputFileTracingExcludes: {
    "*": [
      "./.cache/**",
      "./.pgdata/**",
      "./tools/**",
      "./node_modules/**/onnxruntime-node/**",
      "./node_modules/**/@huggingface/transformers/**",
      "./node_modules/**/*.node",
      "./node_modules/**/*.wasm",
    ],
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
