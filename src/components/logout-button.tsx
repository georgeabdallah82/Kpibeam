"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await authClient.signOut();
        router.push("/login");
        router.refresh();
      }}
      aria-label="Log out"
      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2 text-sm text-muted hover:text-paper sm:px-4"
    >
      <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
      <span className="hidden sm:inline">Log out</span>
    </button>
  );
}
