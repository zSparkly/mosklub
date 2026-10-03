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
  // Só em dev: upload e imagem do print passam pelo Next até o game (o socket vai direto).
  async rewrites() {
    const to = process.env.RT_DEV_PROXY;
    return to ? [{ source: "/rt/evidence/:path*", destination: `${to}/rt/evidence/:path*` }] : [];
  },
};

export default withNextIntl(config);
