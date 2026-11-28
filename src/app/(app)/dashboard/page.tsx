import { getSession } from "@/lib/auth";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await getSession();
  const first = session?.user.name?.split(" ")[0] ?? "there";
  return (
    <div className="flex flex-col gap-4">
      <p className="label">Overview</p>
      <h1 className="text-3xl font-semibold">Welcome, {first}.</h1>
      <p className="max-w-prose text-muted">
        Next: connect your Meta ad account and your numbers will show up here.
      </p>
    </div>
  );
}
