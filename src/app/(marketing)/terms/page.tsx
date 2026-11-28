import { DocPage } from "@/components/marketing/chrome";

export const metadata = { title: "Terms of service" };

// DRAFT — have this reviewed before launch. Replace the [BRACKETED] placeholders.
export default function Page() {
  return (
    <DocPage title="Terms of service" updated="November 28, 2026">
      <p>
        These terms are an agreement between you and [COMPANY LEGAL NAME] (&quot;KPIBEAM&quot;, &quot;we&quot;). By
        creating an account you accept them.
      </p>

      <h2>The service</h2>
      <p>
        KPIBEAM shows analytics for advertising accounts you connect. Numbers come from third parties such as Meta and
        may differ from, or be updated later than, the source. KPIBEAM is a reporting tool, not financial advice.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Keep your login details safe. You are responsible for activity on your account.</li>
        <li>Only connect ad accounts you are authorised to access.</li>
        <li>Don&apos;t misuse the service, try to break it, or access other customers&apos; data.</li>
      </ul>

      <h2>Your data</h2>
      <p>
        You own your data. You give us permission to process it only to provide the service, as described in our{" "}
        <a href="/privacy">privacy policy</a>.
      </p>

      <h2>Plans and payment</h2>
      <p>[PRICING AND BILLING TERMS — to be added when paid plans launch.]</p>

      <h2>Availability</h2>
      <p>
        We work to keep KPIBEAM available and accurate, but the service is provided &quot;as is&quot;. To the extent
        the law allows, we are not liable for indirect losses, or for decisions made based on the numbers shown.
      </p>

      <h2>Ending</h2>
      <p>
        You can stop using KPIBEAM and delete your account at any time. We may suspend accounts that break these
        terms.
      </p>

      <h2>Contact</h2>
      <p>
        <a href="mailto:hello@kpibeam.com">hello@kpibeam.com</a> · Governing law: [JURISDICTION].
      </p>
    </DocPage>
  );
}
