import { fromB64Url, hmacSha256, timingSafeEqual } from "@/lib/crypto";
import { graphGet, graphGetAll, type MetaEnv } from "./graph";

export const META_CALLBACK_PATH = "/api/meta/callback";
export const redirectUri = (env: Pick<MetaEnv, "APP_URL">) => `${env.APP_URL.replace(/\/$/, "")}${META_CALLBACK_PATH}`;

/** Facebook Login for Business dialog. Permissions come from the configuration (ads_read). */
export function buildLoginUrl(env: MetaEnv, state: string) {
  const u = new URL(`https://www.facebook.com/${env.META_GRAPH_VERSION}/dialog/oauth`);
  u.searchParams.set("client_id", env.META_APP_ID);
  u.searchParams.set("redirect_uri", redirectUri(env));
  u.searchParams.set("state", state);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("config_id", env.META_LOGIN_CONFIG_ID);
  u.searchParams.set("override_default_response_type", "true");
  return u.toString();
}

type TokenResponse = { access_token: string; token_type?: string; expires_in?: number };

/** Exchange the OAuth code, then upgrade to a long-lived (~60 day) user token. */
export async function exchangeCodeForLongLivedToken(env: MetaEnv, code: string) {
  const short = await graphGet<TokenResponse>(env, "oauth/access_token", {
    client_id: env.META_APP_ID,
    client_secret: env.META_APP_SECRET,
    redirect_uri: redirectUri(env),
    code,
  });
  try {
    const long = await graphGet<TokenResponse>(env, "oauth/access_token", {
      grant_type: "fb_exchange_token",
      client_id: env.META_APP_ID,
      client_secret: env.META_APP_SECRET,
      fb_exchange_token: short.data.access_token,
    });
    return long.data;
  } catch {
    // Facebook Login for Business can already return a long-lived token; keep the one we have.
    return short.data;
  }
}

/** Scopes and expiry of a user token, as Meta reports them. */
export async function debugToken(env: MetaEnv, token: string) {
  const { data } = await graphGet<{
    data: { is_valid: boolean; user_id?: string; scopes?: string[]; expires_at?: number; data_access_expires_at?: number };
  }>(env, "debug_token", { input_token: token, access_token: `${env.META_APP_ID}|${env.META_APP_SECRET}` });
  return data.data;
}

export async function fetchMe(env: MetaEnv, token: string) {
  const { data } = await graphGet<{ id: string; name?: string }>(env, "me", { fields: "id,name" }, token);
  return data;
}

export type MetaAdAccount = {
  id: string; // act_...
  name: string;
  currency?: string;
  timezone_name?: string;
  account_status?: number;
  business?: { id: string; name: string };
};

const AD_ACCOUNT_FIELDS = "id,name,currency,timezone_name,account_status";

/** Ad accounts the user can read. `business{}` needs business_management, so it is only a best-effort extra. */
export async function fetchAdAccounts(env: MetaEnv, token: string) {
  try {
    return await graphGetAll<MetaAdAccount>(
      env,
      "me/adaccounts",
      { fields: `${AD_ACCOUNT_FIELDS},business{id,name}`, limit: "200" },
      token,
    );
  } catch {
    try {
      return await graphGetAll<MetaAdAccount>(env, "me/adaccounts", { fields: AD_ACCOUNT_FIELDS, limit: "200" }, token);
    } catch {
      // Last resort: the bare minimum. Currency/timezone are filled in later by the sync.
      return graphGetAll<MetaAdAccount>(env, "me/adaccounts", { fields: "id,name", limit: "100" }, token);
    }
  }
}

/** Revoke all permissions this user granted to the app (best effort). */
export async function revokePermissions(env: MetaEnv, token: string) {
  const u = new URL(`https://graph.facebook.com/${env.META_GRAPH_VERSION}/me/permissions`);
  u.searchParams.set("access_token", token);
  await fetch(u, { method: "DELETE" }).catch(() => undefined);
}

/** Verify and decode a Meta `signed_request` (deauthorize / data-deletion callbacks). */
export async function parseSignedRequest(signedRequest: string, appSecret: string) {
  const [sigPart, payloadPart] = signedRequest.split(".");
  if (!sigPart || !payloadPart) return null;
  const expected = await hmacSha256(appSecret, payloadPart);
  if (!timingSafeEqual(fromB64Url(sigPart), expected)) return null;
  const payload = JSON.parse(new TextDecoder().decode(fromB64Url(payloadPart))) as {
    algorithm?: string;
    user_id?: string;
    issued_at?: number;
  };
  if (payload.algorithm?.toUpperCase() !== "HMAC-SHA256") return null;
  return payload;
}

/** Human labels for Meta's account_status codes. */
export const accountStatusLabel = (s?: number | null) =>
  ({ 1: "Active", 2: "Disabled", 3: "Unsettled", 7: "Pending review", 8: "Pending settlement", 9: "In grace period", 100: "Pending closure", 101: "Closed" })[
    s ?? 1
  ] ?? "Unknown";
