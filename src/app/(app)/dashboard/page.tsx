import { redirect } from "next/navigation";
import { requireWorkspace } from "@/lib/auth";
import { trackedAccounts } from "@/queries/accounts";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Dashboard" };

export default async function DashboardIndex() {
  const { user, workspaceId } = await requireWorkspace();
  const accounts = await trackedAccounts(workspaceId);
  if (accounts.length) redirect(`/dashboard/${accounts[0].id}`);
  const first = user.name?.split(" ")[0] ?? "there";
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <p className="label">Overview</p>
      <h1 className="text-3xl font-semibold">Welcome, {first}.</h1>
      <p className="text-muted">Connect your Meta ad account to see spend, ROAS and CPA here. It takes about a minute.</p>
      <a href="/api/meta/connect" className={buttonClass("primary", "self-start")}>
        Connect Meta
      </a>
      <p className="text-xs text-muted">Read-only. KPIBEAM can never edit your ads or spend money.</p>
    </div>
  );
}
