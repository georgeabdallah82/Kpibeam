import Link from "next/link";
import { Settings, ShieldCheck } from "lucide-react";
import { requireSession } from "@/lib/auth";
import { isAdminEmail } from "@/lib/admin";
import { getTheme } from "@/lib/theme";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-switch";

export const dynamic = "force-dynamic";

const navLink = "inline-flex min-h-11 items-center rounded-full px-2 text-sm text-muted hover:text-paper sm:px-4";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const theme = await getTheme();
  const admin = isAdminEmail(session.user.email);
  return (
    <div data-theme={theme} className="min-h-dvh bg-ink text-paper">
      <header className="flex items-center justify-between gap-2 border-b border-line/60 px-3 py-3 sm:px-8">
        <Link href="/dashboard" aria-label="KPIBEAM dashboard" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/kpibeam-logo-for-dark-bg.svg" alt="KPIBEAM" width={96} height={27} className="logo-on-dark h-[27px] w-[96px] max-w-none" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/kpibeam-logo-black.svg" alt="" aria-hidden="true" width={96} height={27} className="logo-on-light h-[27px] w-[96px] max-w-none" />
        </Link>
        <nav aria-label="Account" className="flex items-center">
          <Link href="/dashboard" className={navLink.replace("inline-flex", "hidden sm:inline-flex")}>
            Dashboard
          </Link>
          {admin && (
            <Link href="/admin" aria-label="Admin" className={`${navLink} min-w-11 justify-center`}>
              <ShieldCheck size={16} strokeWidth={1.5} aria-hidden="true" className="sm:hidden" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          <Link href="/settings/profile" aria-label="Settings" className={`${navLink} min-w-11 justify-center`}>
            <Settings size={16} strokeWidth={1.5} aria-hidden="true" className="sm:hidden" />
            <span className="hidden sm:inline">Settings</span>
          </Link>
          <ThemeToggle theme={theme} />
          <LogoutButton />
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8 sm:py-8">{children}</main>
    </div>
  );
}
