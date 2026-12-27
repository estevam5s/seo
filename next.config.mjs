/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["cheerio"],
  experimental: { instrumentationHook: true },
};
export default nextConfig;
