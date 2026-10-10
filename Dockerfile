FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /app

FROM base AS build
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_SITE_URL
ARG NOINDEX=1
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NOINDEX=$NOINDEX NEXT_TELEMETRY_DISABLED=1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm prisma generate && pnpm test:unit && pnpm build && pnpm build:game

FROM base AS web
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
# Verify the standalone image contains a compatible JS/native Sharp pair.
RUN node -e "require('sharp')({create:{width:1,height:1,channels:3,background:'black'}}).webp().toBuffer().catch(e=>{console.error(e);process.exit(1)})"
CMD ["node", "server.js"]

# ponytail: node_modules completo; podar dev deps se o tamanho da imagem incomodar.
FROM base AS game
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/dist ./dist
COPY --from=build /app/scripts/fixtures ./scripts/fixtures
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/main.mjs"]
