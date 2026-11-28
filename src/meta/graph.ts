// Minimal Meta Graph / Marketing API client. All Meta HTTP goes through here.

export type MetaEnv = {
  APP_URL: string;
  META_APP_ID: string;
  META_APP_SECRET: string;
  META_LOGIN_CONFIG_ID: string;
  META_GRAPH_VERSION: string;
  TOKEN_ENCRYPTION_KEY: string;
};

export class MetaApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: number,
    public subcode?: number,
    public usage?: MetaUsage,
  ) {
    super(message);
    this.name = "MetaApiError";
  }
  /** Token expired, revoked or password changed → user must reconnect. */
  get isAuthError() {
    return this.code === 190 || this.code === 102;
  }
  /** Rate limited / throttled → retry later. */
  get isRateLimit() {
    return [4, 17, 32, 613, 80000, 80003, 80004, 80014].includes(this.code ?? -1);
  }
}

/** Highest usage % across Meta's throttling headers, and Meta's suggested wait (minutes). */
export type MetaUsage = { maxPct: number; waitMinutes: number };

export function readUsage(headers: Headers): MetaUsage {
  let maxPct = 0;
  let waitMinutes = 0;
  const take = (o: Record<string, unknown>) => {
    for (const k of ["call_count", "total_cputime", "total_time", "acc_id_util_pct"]) {
      const v = Number(o[k]);
      if (Number.isFinite(v)) maxPct = Math.max(maxPct, v);
    }
    const w = Number(o["estimated_time_to_regain_access"]);
    if (Number.isFinite(w)) waitMinutes = Math.max(waitMinutes, w);
  };
  for (const name of ["x-business-use-case-usage", "x-ad-account-usage", "x-app-usage"]) {
    const raw = headers.get(name);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (name === "x-business-use-case-usage" && parsed && typeof parsed === "object") {
        for (const arr of Object.values(parsed as Record<string, unknown[]>)) {
          for (const o of arr ?? []) take(o as Record<string, unknown>);
        }
      } else if (parsed && typeof parsed === "object") {
        take(parsed as Record<string, unknown>);
      }
    } catch {
      /* ignore malformed header */
    }
  }
  return { maxPct, waitMinutes };
}

export function graphUrl(env: Pick<MetaEnv, "META_GRAPH_VERSION">, path: string, params: Record<string, string> = {}) {
  const u = new URL(`https://graph.facebook.com/${env.META_GRAPH_VERSION}/${path.replace(/^\//, "")}`);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u;
}

/** GET a Graph endpoint (or a full `paging.next` URL). Throws MetaApiError on failure. */
export async function graphGet<T>(
  env: Pick<MetaEnv, "META_GRAPH_VERSION">,
  pathOrUrl: string,
  params: Record<string, string>,
  accessToken?: string,
): Promise<{ data: T; usage: MetaUsage }> {
  const u = pathOrUrl.startsWith("https://") ? new URL(pathOrUrl) : graphUrl(env, pathOrUrl, params);
  if (accessToken && !u.searchParams.has("access_token")) u.searchParams.set("access_token", accessToken);
  const res = await fetch(u, { headers: { Accept: "application/json" } });
  const usage = readUsage(res.headers);
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number; error_subcode?: number } };
  if (!res.ok || body.error) {
    const e = body.error ?? {};
    throw new MetaApiError(e.message ?? `Meta API error ${res.status}`, res.status, e.code, e.error_subcode, usage);
  }
  return { data: body as T, usage };
}

/** Follow `paging.next` until done (or `maxPages`). */
export async function graphGetAll<T>(
  env: Pick<MetaEnv, "META_GRAPH_VERSION">,
  path: string,
  params: Record<string, string>,
  accessToken: string,
  maxPages = 50,
): Promise<T[]> {
  const out: T[] = [];
  let next: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const { data } = await graphGet<{ data: T[]; paging?: { next?: string } }>(env, next ?? path, next ? {} : params, accessToken);
    out.push(...(data.data ?? []));
    next = data.paging?.next;
    if (!next) break;
  }
  return out;
}
