import { handleMetaDeletion } from "@/meta/deletion";

// Meta calls this when a user removes KPIBEAM in Facebook → Business integrations.
export async function POST(req: Request) {
  const done = await handleMetaDeletion(req);
  return new Response(null, { status: done ? 200 : 400 });
}
