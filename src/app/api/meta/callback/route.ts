import { NextResponse } from "next/server";
import { getDb } from "@/db/client";
import { getAuth } from "@/lib/auth";
import { getMetaEnv } from "@/meta/env";
import { MetaApiError } from "@/meta/graph";
import { debugToken, exchangeCodeForLongLivedToken, fetchAdAccounts, fetchMe } from "@/meta/oauth";
import { upsertAdAccounts, upsertConnection } from "@/meta/store";

const STATE_COOKIE = "kb_meta_state";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (q: string, extra = "") => {
    const res = NextResponse.redirect(new URL(`/settings/accounts?meta=${q}${extra}`, req.url));
    res.cookies.delete({ name: STATE_COOKIE, path: "/api/meta" });
    return res;
  };

  const session = await getAuth().api.getSession({ headers: req.headers });
  const workspaceId = session?.session.activeOrganizationId;
  if (!session || !workspaceId) return NextResponse.redirect(new URL("/login", req.url));

  if (url.searchParams.get("error")) return back("cancelled");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = req.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(`${STATE_COOKIE}=`))
    ?.slice(STATE_COOKIE.length + 1);
  if (!code || !state || !cookieState || state !== cookieState) return back("invalid-state");

  const env = getMetaEnv();
  if (!env.TOKEN_ENCRYPTION_KEY || env.TOKEN_ENCRYPTION_KEY.length < 32) return back("error", "&step=key");
  let step = "exchange";
  try {
    const token = await exchangeCodeForLongLivedToken(env, code);
    step = "debug";
    const info = await debugToken(env, token.access_token);
    if (!info.scopes?.includes("ads_read")) return back("missing-permission");
    step = "me";
    const me = await fetchMe(env, token.access_token);
    const expiresAt = info.expires_at
      ? new Date(info.expires_at * 1000)
      : token.expires_in
        ? new Date(Date.now() + token.expires_in * 1000)
        : null;

    step = "save";
    const db = getDb();
    const connectionId = await upsertConnection(db, env, {
      workspaceId,
      userId: session.user.id,
      fbUserId: me.id,
      fbName: me.name,
      token: token.access_token,
      scopes: info.scopes,
      expiresAt,
    });
    step = "adaccounts";
    const accounts = await fetchAdAccounts(env, token.access_token);
    await upsertAdAccounts(db, workspaceId, connectionId, accounts);

    const res = NextResponse.redirect(new URL("/connect/accounts", req.url));
    res.cookies.delete({ name: STATE_COOKIE, path: "/api/meta" });
    return res;
  } catch (err) {
    const code = err instanceof MetaApiError ? err.code : undefined;
    console.error("meta callback failed", { step, code, msg: err instanceof Error ? err.message : String(err) });
    // Meta's message is safe to show (no tokens) and makes support far easier.
    const msg = err instanceof MetaApiError ? `&msg=${encodeURIComponent(err.message.slice(0, 200))}` : "";
    return back("error", `&step=${step}${code ? `&code=${code}` : ""}${msg}`);
  }
}
