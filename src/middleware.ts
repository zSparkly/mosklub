import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import createIntlMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intl = createIntlMiddleware(routing);

/** Só em dev: tolera relógio da máquina fora de sincronia (o padrão do Clerk é 5s). */
function devClockSkew() {
  return process.env.NODE_ENV !== "production" ? { clockSkewInMs: 120_000 } : {};
}
const isApp = createRouteMatcher(["/app(.*)", "/en/app(.*)"]);

export default clerkMiddleware(async (auth, req) => {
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
