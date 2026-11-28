import { Monitor, Moon, Sun } from "lucide-react";
import { setTheme } from "@/app/(app)/actions";
import type { Theme } from "@/lib/theme";

const NEXT: Record<Theme, Theme> = { dark: "light", light: "system", system: "dark" };
const LABEL: Record<Theme, string> = { dark: "Dark", light: "Light", system: "Match device" };
const ICON = { dark: Moon, light: Sun, system: Monitor };

/** Header button: cycles dark → light → match device. */
export function ThemeToggle({ theme }: { theme: Theme }) {
  const Icon = ICON[theme];
  return (
    <form action={setTheme}>
      <input type="hidden" name="theme" value={NEXT[theme]} />
      <button
        type="submit"
        aria-label={`Theme: ${LABEL[theme]}. Switch to ${LABEL[NEXT[theme]]}`}
        title={`Theme: ${LABEL[theme]}`}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted hover:text-paper"
      >
        <Icon size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>
    </form>
  );
}

/** Settings: three explicit choices. */
export function ThemePicker({ theme }: { theme: Theme }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="label">Appearance</span>
      <div className="flex w-fit gap-1 rounded-full bg-raised p-1 text-sm">
        {(["dark", "light", "system"] as Theme[]).map((t) => {
          const Icon = ICON[t];
          return (
            <form key={t} action={setTheme}>
              <input type="hidden" name="theme" value={t} />
              <button
                type="submit"
                aria-pressed={theme === t}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 ${theme === t ? "bg-paper text-ink" : "text-muted hover:text-paper"}`}
              >
                <Icon size={14} strokeWidth={1.5} aria-hidden="true" />
                {LABEL[t]}
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}
