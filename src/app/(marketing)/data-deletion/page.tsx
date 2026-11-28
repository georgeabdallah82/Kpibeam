import { DocPage } from "@/components/marketing/chrome";

export const metadata = { title: "Data deletion" };

export default function Page() {
  return (
    <DocPage title="Delete your data" updated="November 28, 2026">
      <p>You can remove your data from KPIBEAM at any time, in any of these ways.</p>

      <h2>Disconnect one Meta account</h2>
      <ul>
        <li>In KPIBEAM, open Settings → Connected accounts and choose Disconnect.</li>
        <li>We delete its access token immediately and its advertising data within 30 days.</li>
      </ul>

      <h2>Remove KPIBEAM from Facebook</h2>
      <ul>
        <li>On Facebook, go to Settings &amp; privacy → Settings → Business integrations.</li>
        <li>Find KPIBEAM and click Remove.</li>
        <li>Meta tells us automatically, and we delete the data that came from your Facebook account within 30 days.</li>
      </ul>

      <h2>Delete your whole KPIBEAM account</h2>
      <ul>
        <li>
          Email <a href="mailto:privacy@kpibeam.com">privacy@kpibeam.com</a> from the address you signed up with and
          ask us to delete your account.
        </li>
        <li>We delete your account and all its data within 30 days and confirm by email.</li>
      </ul>
    </DocPage>
  );
}
