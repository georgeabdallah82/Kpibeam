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
      className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-muted hover:text-paper"
    >
      <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
      Log out
    </button>
  );
}
