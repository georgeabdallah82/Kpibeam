import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getSession()) redirect("/dashboard");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-10 px-4 py-12">
      <Link href="/" aria-label="KPIBEAM home">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/kpibeam-logo-for-dark-bg.svg" alt="KPIBEAM" width={120} height={34} />
      </Link>
      {children}
    </main>
  );
}
