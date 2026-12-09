/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // `STATIC_EXPORT=1 pnpm build` produces a plain static site in `out/` for
  // hosts that cannot run a Next.js server (Cloudflare Pages, GitHub Pages).
  // Left unset, the app builds normally and `pnpm start` serves middleware.
  ...(process.env.STATIC_EXPORT === '1' ? { output: 'export' } : {}),
}

export default nextConfig
