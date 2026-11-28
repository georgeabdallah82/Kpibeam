import { handleMetaDeletion } from "@/meta/deletion";

// Meta "Data deletion request callback". Must answer with a status URL and confirmation code.
export async function POST(req: Request) {
  const done = await handleMetaDeletion(req);
  if (!done) return Response.json({ error: "invalid signed_request" }, { status: 400 });
  const code = crypto.randomUUID();
  return Response.json({ url: `${done.appUrl}/data-deletion?confirmation=${code}`, confirmation_code: code });
}
