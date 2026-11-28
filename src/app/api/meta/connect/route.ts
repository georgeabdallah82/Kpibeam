import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { randomToken } from "@/lib/crypto";
import { getMetaEnv, metaConfigured } from "@/meta/env";
import { buildLoginUrl } from "@/meta/oauth";

const STATE_COOKIE = "kb_meta_state";

/** Starts Facebook Login for Business. State is bound to the browser via an httpOnly cookie. */
export async function GET(req: Request) {
  const session = await getAuth().api.getSession({ headers: req.headers });
  if (!session) return NextResponse.redirect(new URL("/login", req.url));
  const env = getMetaEnv();
  if (!metaConfigured(env)) return NextResponse.redirect(new URL("/settings/accounts?meta=not-configured", req.url));

  const state = randomToken();
  const res = NextResponse.redirect(buildLoginUrl(env, state));
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: new URL(req.url).protocol === "https:",
    sameSite: "lax",
    path: "/api/meta",
    maxAge: 600,
  });
  return res;
}
