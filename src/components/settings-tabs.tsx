import Link from "next/link";

export function SettingsTabs({ active }: { active: "profile" | "accounts" }) {
  const tab = (key: typeof active, href: string, label: string) => (
    <Link
      href={href}
      aria-current={active === key ? "page" : undefined}
      className={`inline-flex min-h-10 items-center rounded-full px-4 ${active === key ? "bg-paper text-ink" : "text-muted hover:text-paper"}`}
    >
      {label}
    </Link>
  );
  return (
    <nav aria-label="Settings" className="flex w-fit gap-1 rounded-full bg-raised p-1 text-sm">
      {tab("profile", "/settings/profile", "Profile")}
      {tab("accounts", "/settings/accounts", "Connected accounts")}
    </nav>
  );
}
