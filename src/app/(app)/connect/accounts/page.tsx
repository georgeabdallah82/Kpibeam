import Link from "next/link";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { adAccounts } from "@/db/schema";
import { requireWorkspace } from "@/lib/auth";
import { accountStatusLabel } from "@/meta/oauth";
import { Button } from "@/components/ui/button";
import { saveAccountSelection } from "../../actions";

export const metadata = { title: "Choose ad accounts" };

export default async function ChooseAccountsPage() {
  const { workspaceId } = await requireWorkspace();
  const accounts = await getDb().query.adAccounts.findMany({
    where: eq(adAccounts.workspaceId, workspaceId),
    orderBy: (a, { asc }) => [asc(a.name)],
  });

  if (!accounts.length)
    return (
      <div className="flex max-w-lg flex-col gap-4">
        <h1 className="text-3xl font-semibold">No ad accounts found</h1>
        <p className="text-muted">
          This Facebook profile has no ad accounts we can read. Check you picked the right accounts in the Facebook
          window, or connect a different profile.
        </p>
        <Link href="/api/meta/connect" className="text-signal hover:underline">
          Connect again
        </Link>
      </div>
    );

  const anyEnabled = accounts.some((a) => a.enabled);
  return (
    <form action={saveAccountSelection} className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="label">Connect Meta · step 2 of 2</p>
        <h1 className="text-3xl font-semibold">Which ad accounts should we track?</h1>
        <p className="text-muted">We&apos;ll pull the last 90 days for each. You can change this later in Settings.</p>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Ad accounts</legend>
        {accounts.map((a) => (
          <label
            key={a.id}
            className="flex min-h-16 cursor-pointer items-center gap-4 rounded-md bg-graphite px-4 py-3 has-[:checked]:ring-1 has-[:checked]:ring-paper"
          >
            <input
              type="checkbox"
              name="account"
              value={a.id}
              defaultChecked={anyEnabled ? a.enabled : a.accountStatus === 1}
              className="size-5 accent-[#C6F432]"
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{a.name}</span>
              <span className="num truncate text-xs text-muted">
                {a.metaAccountId} · {a.currency ?? "—"}
                {a.businessName ? ` · ${a.businessName}` : ""}
              </span>
            </span>
            {a.accountStatus !== 1 && <span className="label">{accountStatusLabel(a.accountStatus)}</span>}
          </label>
        ))}
      </fieldset>
      <Button type="submit" className="self-start">
        Start tracking
      </Button>
    </form>
  );
}
