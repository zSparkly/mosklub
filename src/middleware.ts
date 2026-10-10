import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import createIntlMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { RequestLimiter } from "./lib/request-limiter";
const mutations = new RequestLimiter(60);

const intl = createIntlMiddleware(routing);

/** Só em dev: tolera relógio da máquina fora de sincronia (o padrão do Clerk é 5s). */
function devClockSkew() {
  return process.env.NODE_ENV !== "production" ? { clockSkewInMs: 120_000 } : {};
}
const isApp = createRouteMatcher(["/app(.*)", "/en/app(.*)"]);

export default clerkMiddleware(async (auth, req) => {
  if (req.nextUrl.pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    try {
      const origin = req.headers.get("origin");
      if (!origin || new URL(origin).host !== req.headers.get("host")) return NextResponse.json({error: "invalid_origin"}, {status: 403});
    } catch { return NextResponse.json({error: "invalid_origin"}, {status: 403}); }
    const {userId} = await auth();
    if (!userId) return NextResponse.json({error: "unauthorized"}, {status: 401});
    if (!mutations.allow(userId)) return NextResponse.json({error: "rate_limited"}, {status: 429, headers: {"Retry-After": "60"}});
    if (Number(req.headers.get("content-length") ?? 0) > 6 * 1024 * 1024) return NextResponse.json({error: "body_too_large"}, {status: 413});
  }
  if (req.nextUrl.pathname.startsWith("/api") || req.nextUrl.pathname.startsWith("/rt")) return;
  if (isApp(req) && !(await auth()).userId) {
    const prefix = req.nextUrl.pathname.startsWith("/en/") ? "/en" : "";
    const url = new URL(`${prefix}/sign-in`, req.url);
    url.searchParams.set("redirect_url", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return intl(req);
}, devClockSkew());

export const config = { matcher: ["/((?!_next|.*\\..*).*)", "/(api)(.*)"] };
