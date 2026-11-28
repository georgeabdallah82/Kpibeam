import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between border-b border-raised px-4 py-3 sm:px-8">
        <Link href="/dashboard" aria-label="KPIBEAM dashboard">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/kpibeam-logo-for-dark-bg.svg" alt="KPIBEAM" width={96} height={27} />
        </Link>
        <nav aria-label="Account" className="flex items-center gap-1">
          <Link href="/settings/accounts" className="inline-flex min-h-11 items-center rounded-full px-4 text-sm text-muted hover:text-paper">
            Settings
          </Link>
          <LogoutButton />
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">{children}</main>
    </div>
  );
}
