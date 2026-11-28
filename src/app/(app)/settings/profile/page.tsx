import { and, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { account as accountTable, organization } from "@/db/schema";
import { requireWorkspace } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SettingsTabs } from "@/components/settings-tabs";
import { deleteAccount, saveProfile } from "../../actions";
import { ThemePicker } from "@/components/theme-switch";
import { getTheme } from "@/lib/theme";
import { ChangePasswordForm } from "@/components/change-password-form";

export const metadata = { title: "Profile" };

const CURRENCIES = ["USD", "EUR", "GBP", "AED", "SAR", "LBP", "EGP", "QAR", "KWD", "TRY", "CAD", "AUD"];
const select =
  "min-h-11 rounded-sm border border-line bg-raised px-3 text-base text-paper outline-none focus:border-paper";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string; delete?: string }> }) {
  const { saved, delete: del } = await searchParams;
  const { user, workspaceId } = await requireWorkspace();
  const ws = await getDb().query.organization.findFirst({ where: eq(organization.id, workspaceId) });
  const zones = Intl.supportedValuesOf("timeZone");
  const hasPassword = Boolean(
    await getDb().query.account.findFirst({
      where: and(eq(accountTable.userId, user.id), eq(accountTable.providerId, "credential")),
    }),
  );
  const tz = ws?.timezone ?? (user as { timezone?: string | null }).timezone ?? "";

  return (
    <div className="flex max-w-xl flex-col gap-8">
      <div className="flex flex-col gap-4">
        <p className="label">Settings</p>
        <h1 className="text-3xl font-semibold">Profile</h1>
        <SettingsTabs active="profile" />
      </div>
      {saved && (
        <p role="status" className="rounded-sm border border-line px-4 py-3 text-sm">
          Saved.
        </p>
      )}
      <ThemePicker theme={await getTheme()} />
      <form action={saveProfile} className="flex flex-col gap-5">
        <Field label="Your name" id="name" defaultValue={user.name ?? ""} required />
        <div className="flex flex-col gap-2">
          <span className="label">Email</span>
          <span className="text-muted">{user.email}</span>
        </div>
        <Field label="Workspace name" id="workspace" defaultValue={ws?.name ?? ""} />
        <div className="flex flex-col gap-2">
          <label htmlFor="currency" className="label">
            Reporting currency
          </label>
          <select id="currency" name="currency" defaultValue={ws?.currency ?? ""} className={select}>
            <option value="">Each ad account&apos;s own currency</option>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <p className="text-xs text-muted">
            Numbers are shown in each ad account&apos;s currency. Converting between currencies comes later.
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="timezone" className="label">
            Timezone
          </label>
          <select id="timezone" name="timezone" defaultValue={tz} className={select}>
            <option value="">Use each ad account&apos;s timezone</option>
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
          <p className="text-xs text-muted">Days on the dashboard follow the ad account&apos;s timezone, like in Ads Manager.</p>
        </div>
        <Button type="submit" className="self-start">
          Save
        </Button>
      </form>
      {hasPassword ? (
        <div className="border-t border-line pt-8">
          <ChangePasswordForm />
        </div>
      ) : (
        <p className="border-t border-line pt-8 text-sm text-muted">You sign in with Google, so there&apos;s no password to change.</p>
      )}
      <section aria-labelledby="delete-heading" className="flex flex-col gap-4 border-t border-line pt-8">
        <h2 id="delete-heading" className="text-lg font-semibold">
          Delete account
        </h2>
        <p className="text-sm text-muted">
          Deletes your account, your workspace, every connected Meta profile and all synced numbers. KPIBEAM&apos;s
          access is also removed on Facebook. This can&apos;t be undone.
        </p>
        <form action={deleteAccount} className="flex flex-col gap-4">
          <Field label="Type DELETE to confirm" id="confirm" autoComplete="off" required />
          {del === "confirm" && (
            <p role="alert" className="text-sm text-coral">
              ▼ Type DELETE exactly to confirm.
            </p>
          )}
          <button
            type="submit"
            className="inline-flex min-h-11 items-center self-start rounded-full border border-coral px-6 text-sm font-semibold text-coral hover:bg-coral/10"
          >
            Delete my account
          </button>
        </form>
      </section>
    </div>
  );
}
