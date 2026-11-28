import "server-only";
import { cookies } from "next/headers";

export const THEMES = ["dark", "light", "system"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "kb_theme";

/** Dark-first: dark unless the user picked something else. */
export async function getTheme(): Promise<Theme> {
  const v = (await cookies()).get(THEME_COOKIE)?.value;
  return (THEMES as readonly string[]).includes(v ?? "") ? (v as Theme) : "dark";
}
