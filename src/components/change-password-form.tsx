"use client";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";

export function ChangePasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const next = String(d.get("newPassword"));
    setError(null);
    setDone(false);
    if (next !== String(d.get("confirmPassword"))) return setError("New passwords don't match.");
    setBusy(true);
    const { error } = await authClient.changePassword({
      currentPassword: String(d.get("currentPassword")),
      newPassword: next,
      revokeOtherSessions: true,
    });
    setBusy(false);
    if (error) return setError(error.status === 400 ? "Current password is wrong." : (error.message ?? "Could not change password."));
    form.reset();
    setDone(true);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <h2 className="text-lg font-semibold">Change password</h2>
      <Field label="Current password" id="currentPassword" type="password" autoComplete="current-password" required />
      <Field label="New password" id="newPassword" type="password" autoComplete="new-password" minLength={8} required />
      <Field label="Confirm new password" id="confirmPassword" type="password" autoComplete="new-password" minLength={8} required />
      <FormError message={error} />
      {done && (
        <p role="status" className="rounded-sm border border-line px-4 py-3 text-sm">
          Password changed. Other devices were logged out.
        </p>
      )}
      <Button type="submit" variant="secondary" disabled={busy} className="self-start">
        {busy ? "Saving…" : "Change password"}
      </Button>
    </form>
  );
}
