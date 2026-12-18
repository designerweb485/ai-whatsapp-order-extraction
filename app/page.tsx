import DemoApp from "@/components/DemoApp";
import InfoSections from "@/components/InfoSections";
import { CALL_URL, PORTFOLIO_URL } from "@/lib/links";

export default function HomePage() {
  return (
    <div id="top" className="page-bg min-h-screen overflow-x-hidden text-slate-100">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050b1a]/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a
            href="#top"
            className="flex min-w-0 items-center gap-2.5 rounded-lg text-white"
            aria-label="Muhammad Qasim Afzal, back to top"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
              MQ
            </span>
            <span className="truncate text-xs font-semibold sm:text-base">Muhammad Qasim Afzal</span>
          </a>
          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-3" aria-label="Main">
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white sm:inline-flex"
            >
              Portfolio
            </a>
            <a
              href={CALL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 sm:px-4 sm:text-sm"
            >
              <span className="sm:hidden">Book a Call</span>
              <span className="hidden sm:inline">Book a Discovery Call</span>
            </a>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 sm:pb-8 sm:pt-12">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Live demo · sample data
            </span>
            <span className="inline-flex items-center rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
              Built for SaaS, ERP and AI Integrations
            </span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            AI WhatsApp Order Extraction Demo
          </h1>
          <p className="mt-2.5 text-lg font-semibold text-blue-200 sm:text-xl">
            AI prepares. Human confirms. System records.
          </p>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Try the full workflow in 30 seconds: paste a WhatsApp order or pick a sample, let AI
            extract the order, check and edit it, then approve. Demo uses sample WhatsApp order
            text. In production, WhatsApp Business API webhook sends orders automatically.
          </p>
        </section>

        <DemoApp />

        <InfoSections />
      </main>

      <footer className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="text-sm font-semibold text-slate-200">Muhammad Qasim Afzal</p>
            <p className="mt-0.5">
              Senior Full-Stack Developer for SaaS, ERP and AI Integrations · AI prepares. Human
              confirms. System records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-300 transition hover:text-white"
            >
              Portfolio
            </a>
            <a
              href={CALL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-300 transition hover:text-white"
            >
              Book a Discovery Call
            </a>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 pb-6 text-[11px] text-slate-500 sm:px-6">
          Demo uses sample data only. No real client data is stored or sent. In production, WhatsApp
          Business API webhook sends orders automatically.
        </div>
      </footer>
    </div>
  );
}
