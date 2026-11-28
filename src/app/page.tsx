// Temporary "hello world" page used to prove the GitHub → Cloudflare deploy.
// Replaced by the real landing page in the landing-page step.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/kpibeam-logo-for-dark-bg.svg" alt="KPIBEAM" width={140} height={39} />
      <h1 className="text-5xl font-semibold leading-none sm:text-7xl">See the number that matters.</h1>
      <div className="flex gap-3">
        <a href="/signup" className="inline-flex min-h-11 items-center rounded-full bg-lime px-6 text-sm font-semibold text-ink">Start free</a>
        <a href="/login" className="inline-flex min-h-11 items-center rounded-full border border-line px-6 text-sm">Log in</a>
      </div>
    </main>
  );
}
