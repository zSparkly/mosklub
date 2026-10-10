import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  devIndicators: false,
  // Build de verificação local roda em outra pasta pra não derrubar o next dev.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  outputFileTracingIncludes: { "/**/*": ["./node_modules/.prisma/client/**/*"] },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ] }];
  },
  // Só em dev: upload e imagem do print passam pelo Next até o game (o socket vai direto).
  async rewrites() {
    const to = process.env.RT_DEV_PROXY;
    return to ? [{ source: "/rt/evidence/:path*", destination: `${to}/rt/evidence/:path*` }] : [];
  },
};

export default withNextIntl(config);
