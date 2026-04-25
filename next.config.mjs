/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: 'export',
  basePath: '/life-cost-calculator',
  assetPrefix: '/life-cost-calculator/',
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
