import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  devIndicators: false,
  // Build de verificação local roda em outra pasta pra não derrubar o next dev.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default withNextIntl(config);
