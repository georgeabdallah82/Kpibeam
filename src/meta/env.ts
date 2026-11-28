import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { MetaEnv } from "./graph";

export const getMetaEnv = () => getCloudflareContext().env as unknown as MetaEnv;

/** False until the Meta app id, configuration id and secrets are set. */
export function metaConfigured(env: MetaEnv) {
  return Boolean(
    env.META_APP_ID &&
      env.META_APP_SECRET &&
      env.TOKEN_ENCRYPTION_KEY &&
      env.META_LOGIN_CONFIG_ID &&
      !env.META_LOGIN_CONFIG_ID.startsWith("REPLACE"),
  );
}
