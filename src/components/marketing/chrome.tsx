import Link from "next/link";

export function Logo({ width = 110 }: { width?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/kpibeam-logo-for-dark-bg.svg" alt="KPIBEAM" width={width} height={Math.round(width * 0.28)} />
  );
}

export function SiteNav() {
  return (
    <nav aria-label="Main" className="flex flex-wrap items-center justify-between gap-4">
      <Link href="/" aria-label="KPIBEAM home">
        <Logo />
      </Link>
      <div className="flex items-center gap-2 text-sm sm:gap-6">
        <a href="/#how" className="hidden text-[#C9C7BF] hover:text-paper sm:inline">
          How it works
        </a>
        <a href="/#pricing" className="hidden text-[#C9C7BF] hover:text-paper sm:inline">
          Pricing
        </a>
        <a href="/#faq" className="hidden text-[#C9C7BF] hover:text-paper sm:inline">
          FAQ
        </a>
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center rounded-full border border-line px-5 hover:bg-raised"
        >
          Log in
        </Link>
      </div>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="px-4 py-12 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 text-sm text-muted">
        <div className="flex items-center gap-4">
          <Logo width={88} />
          <span className="num text-xs">© {new Date().getFullYear()} KPIBEAM</span>
        </div>
        <div className="flex flex-wrap gap-6">
          <Link href="/privacy" className="hover:text-paper">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-paper">
            Terms
          </Link>
          <Link href="/data-deletion" className="hover:text-paper">
            Data deletion
          </Link>
          <a href="mailto:hello@kpibeam.com" className="hover:text-paper">
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}

/** Simple readable page shell for legal/info pages (paper background). */
export function DocPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <div className="px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <SiteNav />
        </div>
      </div>
      <main className="bg-paper px-4 py-16 text-ink sm:px-6">
        <article className="mx-auto flex max-w-2xl flex-col gap-5 leading-relaxed [&_a]:text-signal [&_a]:underline [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:text-[#3D3C38] [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:text-[#3D3C38]">
          <h1 className="text-4xl font-semibold">{title}</h1>
          <p className="num text-xs !text-[#55534D]">Last updated: {updated}</p>
          {children}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
