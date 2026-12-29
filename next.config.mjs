/** @type {import('next').NextConfig} */
// Set by the GitHub Pages workflow (e.g. "/CASTASOFT" for a project site).
// Empty on Cloudflare Pages, where the export is served from the domain root.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

const nextConfig = {
  output: 'export',
  ...(basePath ? { basePath } : {}),
  images: {
    unoptimized: true,
  },
  reactStrictMode: false,
  devIndicators: false,
};

export default nextConfig;
