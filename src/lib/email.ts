// Transactional email via Resend's HTTP API (no SDK needed on Workers).
// Without RESEND_API_KEY (local dev) the email is printed to the console instead.
export type EmailEnv = { RESEND_API_KEY?: string; EMAIL_FROM?: string };

export async function sendEmail(env: EmailEnv, msg: { to: string; subject: string; text: string; html?: string }) {
  if (!env.RESEND_API_KEY) {
    console.log(`[email:dev] to=${msg.to} subject="${msg.subject}"\n${msg.text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM ?? "KPIBEAM <hello@kpibeam.com>", ...msg }),
  });
  if (!res.ok) throw new Error(`Email send failed: ${res.status} ${await res.text()}`);
}
