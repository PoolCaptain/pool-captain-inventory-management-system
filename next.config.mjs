/** @type {import('next').NextConfig} */

const nextConfig = {
  reactStrictMode: true,

  images: {
    formats: ["image/avif", "image/webp"],

    minimumCacheTTL: 86400,

    dangerouslyAllowSVG: false,
  },
};

export default nextConfig;