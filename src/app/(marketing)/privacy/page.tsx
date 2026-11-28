import { DocPage } from "@/components/marketing/chrome";

export const metadata = { title: "Privacy policy" };

// DRAFT — have this reviewed before launch. Replace the [BRACKETED] placeholders.
export default function Page() {
  return (
    <DocPage title="Privacy policy" updated="November 28, 2026">
      <p>
        KPIBEAM is operated by [COMPANY LEGAL NAME], [ADDRESS] (&quot;we&quot;). This policy explains what data we
        collect, why, and your choices. Questions: <a href="mailto:privacy@kpibeam.com">privacy@kpibeam.com</a>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Account data: your name, email address, password (stored only as a one-way hash), and your Google profile name and email if you sign in with Google.</li>
        <li>Meta advertising data you connect: ad account names and IDs, currency and timezone, campaign, ad set and ad names and statuses, and performance metrics such as spend, impressions, clicks, purchases and purchase value.</li>
        <li>A Meta access token that lets us read that data. It is encrypted before we store it.</li>
        <li>Basic technical data: IP address and browser type for security and to keep you logged in.</li>
      </ul>

      <h2>What we use it for</h2>
      <ul>
        <li>To show you your advertising numbers in KPIBEAM. That is the only purpose of the Meta data.</li>
        <li>To run your account: login, password resets and service emails.</li>
        <li>To keep the service secure and working.</li>
      </ul>
      <p>
        We access Meta data with read-only permission (<code>ads_read</code>). We never create, edit or pause ads, and
        never spend money on your behalf.
      </p>

      <h2>What we don&apos;t do</h2>
      <ul>
        <li>We don&apos;t sell your data or share it with advertisers or data brokers.</li>
        <li>We don&apos;t use your advertising data to train models or to build profiles across customers.</li>
      </ul>

      <h2>Who processes data for us</h2>
      <ul>
        <li>Cloudflare (hosting, database and storage).</li>
        <li>Resend (sending account emails).</li>
        <li>Google and Meta, only when you choose to sign in with or connect them.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>
        We keep your data while your account is active. When you disconnect a Meta account we delete its token
        immediately and its advertising data within 30 days. When you delete your KPIBEAM account we delete all your
        data within 30 days, except where the law requires us to keep it.
      </p>

      <h2>Your rights</h2>
      <p>
        You can access, correct, export or delete your data at any time. Use the settings in the app, follow the steps
        on our <a href="/data-deletion">data deletion page</a>, or email{" "}
        <a href="mailto:privacy@kpibeam.com">privacy@kpibeam.com</a>. You can also remove KPIBEAM&apos;s access in
        your Facebook settings under Business Integrations.
      </p>

      <h2>Security</h2>
      <p>Data is encrypted in transit (HTTPS) and Meta access tokens are encrypted at rest.</p>

      <h2>Changes</h2>
      <p>If we change this policy we&apos;ll update the date above and tell you by email for significant changes.</p>
    </DocPage>
  );
}
