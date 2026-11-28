import Link from "next/link";
import { SiteFooter, SiteNav } from "@/components/marketing/chrome";

const steps = [
  { n: "01", title: "Sign up", text: "Email or Google. No card needed." },
  { n: "02", title: "Connect Meta", text: "Log in with Facebook and pick the ad accounts you want. Read-only access." },
  { n: "03", title: "See your numbers", text: "We pull the last 90 days and keep them fresh every few hours." },
];

const features = [
  { tag: "KPIs", title: "The seven numbers that matter", text: "Spend, revenue, ROAS, purchases, CPA, CTR and CPM, each against the previous period." },
  { tag: "Drill-down", title: "Campaign to ad in two taps", text: "Sort any column. Open a campaign to see its ad sets, then its ads." },
  { tag: "Signals", title: "Winners and money wasters", text: "Your top 3 ads to scale and the 3 to switch off." },
  { tag: "Agencies", title: "Many accounts, one login", text: "Connect every client account and switch between them in one tap." },
  { tag: "Mobile", title: "Built for your phone", text: "Check yesterday’s numbers in ten seconds, wherever you are." },
  { tag: "Privacy", title: "Read-only and encrypted", text: "We never change your ads. Access tokens are encrypted at rest." },
];

// Pricing not decided yet — placeholders on purpose.
const plans = [
  { name: "Starter", price: "[PRICE]", text: "1 ad account. [PLAN DETAILS]" },
  { name: "Growth", price: "[PRICE]", text: "Up to [N] ad accounts. [PLAN DETAILS]" },
  { name: "Agency", price: "[PRICE]", text: "Unlimited ad accounts. [PLAN DETAILS]" },
];

const faq = [
  { q: "Can KPIBEAM change my ads?", a: "No. We ask Meta for read-only access. We can see your numbers, never edit or spend." },
  { q: "How fresh is the data?", a: "We sync every few hours. Meta updates recent days as late conversions come in, so we refresh the last 7 days each time." },
  { q: "Why is my ROAS different from Ads Manager?", a: "It shouldn’t be by much. We use your ad account’s default attribution setting, the same as Ads Manager." },
  { q: "Do you support Shopify?", a: "Not yet. Shopify is next, for true ROAS based on your real orders." },
  { q: "Can I manage client accounts?", a: "Yes. Connect every ad account you have access to and switch between them." },
  { q: "How do I delete my data?", a: "Disconnect Meta in Settings, or delete your account. See our data deletion page for details." },
];

export default function Home() {
  return (
    <>
      <section className="px-4 pb-24 pt-6 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-16 sm:gap-24">
          <SiteNav />
          <div className="flex flex-wrap items-center gap-12 lg:gap-16">
            <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-8">
              <span className="label !text-xs">Meta ads analytics</span>
              <h1 className="text-[44px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-7xl">
                See the number that matters.
              </h1>
              <p className="max-w-md text-lg text-[#C9C7BF]">
                Connect your Meta ad accounts and see spend, ROAS and CPA on one calm screen. Know which ads make
                money and which waste it.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/signup"
                  className="inline-flex min-h-12 items-center rounded-full bg-lime px-7 font-semibold text-ink hover:brightness-95"
                >
                  Start free
                </Link>
                <a href="#how" className="inline-flex min-h-12 items-center rounded-full border border-line px-7 hover:bg-raised">
                  See how it works
                </a>
              </div>
            </div>

            <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-6 rounded-lg bg-graphite p-6 sm:p-8" aria-label="Example numbers">
              <span className="label">ROAS · last 7 days</span>
              <span className="num text-7xl font-medium leading-none tracking-[-0.04em] text-lime sm:text-[88px]">3.4×</span>
              <span className="num text-sm">
                ▲ 18% <span className="text-muted">vs previous 7 days</span>
              </span>
              <div className="num grid grid-cols-3 gap-4 border-t border-line pt-6">
                <span className="flex flex-col gap-1">
                  <span className="label">Spend</span>$2,910
                </span>
                <span className="flex flex-col gap-1">
                  <span className="label">CPA</span>$19.80
                </span>
                <span className="flex flex-col gap-1">
                  <span className="label">CTR</span>
                  <span className="text-coral">▼ 1.4%</span>
                </span>
              </div>
              <span className="num text-[10px] text-muted">Sample data</span>
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="scroll-mt-4 bg-paper px-4 py-24 text-ink sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-12">
          <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Three steps. About two minutes.</h2>
          <ol className="grid gap-6 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="flex flex-col gap-3 border-t border-stone pt-6">
                <span className="num text-sm text-[#55534D]">{s.n}</span>
                <h3 className="text-xl font-semibold">{s.title}</h3>
                <p className="text-[#3D3C38]">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-4 py-24 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-12">
          <h2 className="max-w-xl text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Everything you need. Nothing you don&apos;t.
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="flex flex-col gap-3 rounded-md bg-graphite p-7">
                <span className="label">{f.tag}</span>
                <h3 className="text-xl font-semibold">{f.title}</h3>
                <p className="text-[15px] text-[#C9C7BF]">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="scroll-mt-4 bg-paper px-4 py-24 text-ink sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col gap-12">
          <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Simple pricing.</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((p) => (
              <div key={p.name} className="flex flex-col gap-4 rounded-lg border border-stone bg-[#FBFAF6] p-8">
                <h3 className="text-xl font-semibold">{p.name}</h3>
                <span className="num text-3xl font-medium">{p.price}</span>
                <p className="flex-1 text-[#3D3C38]">{p.text}</p>
                <Link
                  href="/signup"
                  className="inline-flex min-h-12 items-center justify-center rounded-full bg-ink font-semibold text-paper hover:bg-graphite"
                >
                  Start free
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="scroll-mt-4 bg-paper px-4 pb-24 text-ink sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col">
          <h2 className="mb-6 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Questions</h2>
          {faq.map((item) => (
            <details key={item.q} className="group border-t border-stone py-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-heading text-lg font-semibold">
                {item.q}
                <span aria-hidden="true" className="num text-[#55534D] transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-[#3D3C38]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
