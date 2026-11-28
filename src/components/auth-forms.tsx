"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { GoogleButton } from "@/components/google-button";

function useSubmit(fn: (data: FormData) => Promise<string | null | void>) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const err = await fn(new FormData(e.currentTarget));
      if (err) setError(err);
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return { error, busy, onSubmit };
}

const Divider = () => (
  <div className="flex items-center gap-4 text-xs text-muted">
    <span className="h-px flex-1 bg-line" />
    or
    <span className="h-px flex-1 bg-line" />
  </div>
);

export function LoginForm({ google }: { google: boolean }) {
  const router = useRouter();
  const { error, busy, onSubmit } = useSubmit(async (d) => {
    const { error } = await authClient.signIn.email({
      email: String(d.get("email")),
      password: String(d.get("password")),
    });
    if (error) return error.status === 401 ? "Wrong email or password." : (error.message ?? "Could not log in.");
    router.push("/dashboard");
    router.refresh();
  });
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">Log in</h1>
      {google && (
        <>
          <GoogleButton />
          <Divider />
        </>
      )}
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Email" id="email" type="email" autoComplete="email" required />
        <Field label="Password" id="password" type="password" autoComplete="current-password" required />
        <FormError message={error} />
        <Button type="submit" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </Button>
      </form>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-signal hover:underline">
          Forgot password?
        </Link>
        <Link href="/signup" className="text-signal hover:underline">
          Create account
        </Link>
      </div>
    </div>
  );
}

export function SignupForm({ google }: { google: boolean }) {
  const router = useRouter();
  const { error, busy, onSubmit } = useSubmit(async (d) => {
    const { error } = await authClient.signUp.email({
      name: String(d.get("name")),
      email: String(d.get("email")),
      password: String(d.get("password")),
    });
    if (error) return error.message ?? "Could not create your account.";
    router.push("/dashboard");
    router.refresh();
  });
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">Create your account</h1>
        <p className="text-sm text-muted">Free to start. No card needed.</p>
      </div>
      {google && (
        <>
          <GoogleButton label="Sign up with Google" />
          <Divider />
        </>
      )}
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Name" id="name" autoComplete="name" required />
        <Field label="Email" id="email" type="email" autoComplete="email" required />
        <Field label="Password" id="password" type="password" autoComplete="new-password" minLength={8} required />
        <FormError message={error} />
        <Button type="submit" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-signal hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const { error, busy, onSubmit } = useSubmit(async (d) => {
    const { error } = await authClient.requestPasswordReset({
      email: String(d.get("email")),
      redirectTo: "/reset-password",
    });
    if (error) return error.message ?? "Could not send the email.";
    setSent(true);
  });
  if (sent)
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold">Check your email</h1>
        <p className="text-muted">If that address has an account, a reset link is on its way. It works for 1 hour.</p>
        <Link href="/login" className="text-sm text-signal hover:underline">
          Back to log in
        </Link>
      </div>
    );
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">Forgot password</h1>
        <p className="text-sm text-muted">We&apos;ll email you a link to set a new one.</p>
      </div>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Email" id="email" type="email" autoComplete="email" required />
        <FormError message={error} />
        <Button type="submit" disabled={busy}>
          {busy ? "Sending…" : "Send reset link"}
        </Button>
      </form>
      <Link href="/login" className="text-sm text-signal hover:underline">
        Back to log in
      </Link>
    </div>
  );
}

export function ResetPasswordForm({ token, invalid }: { token: string | null; invalid: boolean }) {
  const router = useRouter();
  const { error, busy, onSubmit } = useSubmit(async (d) => {
    const password = String(d.get("password"));
    if (password !== String(d.get("confirm"))) return "Passwords don't match.";
    const { error } = await authClient.resetPassword({ newPassword: password, token: token ?? "" });
    if (error) return error.message ?? "Could not reset your password.";
    router.push("/login");
  });
  if (invalid || !token)
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold">Link expired</h1>
        <p className="text-muted">This reset link is invalid or has expired.</p>
        <Link href="/forgot-password" className="text-sm text-signal hover:underline">
          Send a new link
        </Link>
      </div>
    );
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">Set a new password</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="New password" id="password" type="password" autoComplete="new-password" minLength={8} required />
        <Field label="Confirm password" id="confirm" type="password" autoComplete="new-password" minLength={8} required />
        <FormError message={error} />
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save password"}
        </Button>
      </form>
    </div>
  );
}
