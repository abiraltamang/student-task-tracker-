import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Allow Google profile images
    domains: ["lh3.googleusercontent.com"],
  },
};

export default nextConfig;
