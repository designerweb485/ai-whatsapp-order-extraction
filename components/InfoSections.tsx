import {
  CALL_URL,
  EMAIL_URL,
  LINKEDIN_RECOMMENDATION_URL,
  PORTFOLIO_CASE_STUDY_URL,
  PORTFOLIO_URL,
} from "@/lib/links";

const PRODUCTION_STEPS = [
  {
    number: "01",
    title: "Customer sends WhatsApp order",
    text: "Customer sends an order message on WhatsApp in English, Urdu or mixed Roman Urdu.",
  },
  {
    number: "02",
    title: "WhatsApp API webhook receives message",
    text: "WhatsApp Business API sends the incoming message to the backend webhook.",
  },
  {
    number: "03",
    title: "AI extracts clean order data",
    text: "AI reads the message and extracts customer, phone, address, items, quantity, unit price and total.",
  },
  {
    number: "04",
    title: "Human confirms",
    text: "Staff checks the extracted order, edits wrong fields, then approves or rejects it.",
  },
  {
    number: "05",
    title: "System records the approved order",
    text: "After approval, the system saves clean order data. Stock, ledger and reports connect as optional scope.",
  },
];

const CLIENT_GETS = [
  {
    title: "WhatsApp order automation",
    text: "Orders move from chat to a clean system without manual re-typing.",
  },
  {
    title: "AI extraction",
    text: "Customer, phone, address, items, quantity, price and total are pulled from each message.",
  },
  {
    title: "Approval screen",
    text: "Staff review and edit extracted data before anything is saved.",
  },
  {
    title: "Order dashboard",
    text: "Every approved order in one list with status and full item detail.",
  },
  {
    title: "Stock and ledger connection option",
    text: "Approved orders can update stock and customer ledger when you need it.",
  },
  {
    title: "Reports",
    text: "Daily, weekly and customer-wise order reports from clean recorded data.",
  },
];

const HUMAN_POINTS = [
  "AI prepares the order. It never saves a final order alone.",
  "Staff edit wrong fields and approve before anything is recorded.",
  "Every order keeps a small audit trail: Received, Extracted, Approved, Recorded.",
];

const PROOF_POINTS = [
  {
    value: "Since 2020",
    label: "Building production software, SaaS and ERP dashboards",
  },
  {
    value: "ERP dashboard built",
    label: "Custom ERP for inventory, sales, ledgers and daily operations",
  },
  {
    value: "5-star reviews",
    label: "Client feedback on Fiverr, Upwork and LinkedIn",
  },
  {
    value: "Response within 24 hours",
    label: "Based in Lahore, remote-first",
  },
];

const PRICING_INCLUDES = [
  "WhatsApp webhook setup guidance",
  "AI extraction",
  "Human approval screen",
  "Order dashboard",
  "Basic reports",
];

export default function InfoSections() {
  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 sm:py-20">
      {/* How production works */}
      <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">
          How it works
        </p>
        <h2
          id="how-it-works-title"
          className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
        >
          How production works
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          This demo simulates the webhook message. Your real workflow runs the same way, with no
          copy and paste for staff.
        </p>

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-3.5 text-sm leading-relaxed text-indigo-100">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-400/20 text-indigo-200">
            i
          </span>
          <p>
            Demo uses sample WhatsApp order text. In production, WhatsApp Business API webhook
            sends orders automatically.
          </p>
        </div>

        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PRODUCTION_STEPS.map((step) => (
            <li
              key={step.number}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:p-5"
            >
              <span className="text-xs font-bold tracking-widest text-indigo-300">
                {step.number}
              </span>
              <h3 className="mt-2 text-sm font-semibold leading-snug text-white">{step.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* What client gets */}
      <section id="what-you-get" aria-labelledby="what-you-get-title" className="scroll-mt-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">
          What client gets
        </p>
        <h2
          id="what-you-get-title"
          className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
        >
          A complete order workflow, not just an AI prompt
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CLIENT_GETS.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why human approval */}
      <section
        id="why-human-approval"
        aria-labelledby="why-human-approval-title"
        className="scroll-mt-24"
      >
        <div className="grid gap-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:p-8 lg:grid-cols-2 lg:gap-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">
              Why human approval
            </p>
            <h2
              id="why-human-approval-title"
              className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
            >
              AI can make mistakes. Humans confirm money, stock and customer data.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              AI can read a message wrong, miss a price, or guess a quantity. For orders that
              touch money, stock and customer records, a human check is not optional.
            </p>
          </div>
          <ul className="space-y-3 self-center">
            {HUMAN_POINTS.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm leading-relaxed text-slate-200"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3 w-3"
                    aria-hidden="true"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Proof strip */}
      <section id="proof" aria-labelledby="proof-title" className="scroll-mt-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">Proof</p>
        <h2
          id="proof-title"
          className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
        >
          Built for real business workflows
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Production delivery, clean safeguards and direct communication. Here is the short version.
        </p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROOF_POINTS.map((point) => (
            <div
              key={point.value}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
            >
              <dt className="text-base font-bold text-white sm:text-lg">{point.value}</dt>
              <dd className="mt-2 text-xs leading-relaxed text-slate-400 sm:text-sm">
                {point.label}
              </dd>
            </div>
          ))}
        </dl>

        <figure className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
          <blockquote className="text-sm leading-relaxed text-slate-200 sm:text-base">
            “Muhammad Qasim Afzal is one of the most dedicated professionals I&apos;ve worked
            with. His expertise as a full-stack developer has been instrumental in our team&apos;s
            success.”
          </blockquote>
          <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 sm:text-sm">
            <a
              href={LINKEDIN_RECOMMENDATION_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 font-semibold text-white underline decoration-white/25 underline-offset-4 transition hover:text-indigo-200 hover:decoration-indigo-300/60"
            >
              Iqra Anwar, LinkedIn Recommendation
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:text-indigo-200"
                aria-hidden="true"
              >
                <path d="M7 17L17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </a>
            <a
              href={PORTFOLIO_CASE_STUDY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-indigo-300 transition hover:text-indigo-200"
            >
              View full case study on portfolio →
            </a>
          </figcaption>
        </figure>
      </section>

      {/* Pricing */}
      <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-24">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-300">
          Pricing
        </p>
        <h2
          id="pricing-title"
          className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
        >
          Clear scope, clear starting price
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Start with one workflow. You get a working flow and clean order data, not a demo that
          stays a demo.
        </p>

        <div className="mt-6 max-w-3xl rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-indigo-600/25 via-slate-900/60 to-violet-600/15 p-5 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-200">
                AI Order Workflow
              </p>
              <h3 className="mt-1 text-xl font-bold text-white sm:text-2xl">
                WhatsApp orders to clean dashboard data
              </h3>
            </div>
            <p className="text-2xl font-bold text-emerald-300 sm:text-3xl">
              From $500
            </p>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            For businesses that receive orders on WhatsApp and want a safe AI workflow with human
            approval before anything is recorded.
          </p>

          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {PRICING_INCLUDES.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-200">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3 w-3"
                    aria-hidden="true"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                </span>
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-semibold text-white">
              Delivery: 14 days
            </span>
            <span className="text-xs text-slate-400">
              Stock, ledger and advanced reports are quoted separately.
            </span>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href={CALL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 sm:w-auto"
            >
              Book a Discovery Call
            </a>
            <a
              href={EMAIL_URL}
              className="inline-flex min-h-11 items-center justify-center text-sm font-medium text-indigo-200 underline decoration-indigo-300/50 underline-offset-4 transition hover:text-white"
            >
              No slot suits you? Email me.
            </a>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        id="contact"
        aria-labelledby="cta-title"
        className="scroll-mt-24 rounded-3xl border border-indigo-400/30 bg-gradient-to-br from-indigo-600/30 via-slate-900/60 to-violet-600/20 px-5 py-10 text-center sm:px-10 sm:py-14"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">
          Need this for your business?
        </p>
        <h2
          id="cta-title"
          className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl"
        >
          Need AI in your business workflow?
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          AI prepares. Human confirms. System records. Start with one workflow and get clean order
          data in days, not months.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <a
            href={CALL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 sm:w-auto"
          >
            Book a Discovery Call
          </a>
          <a
            href={PORTFOLIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 sm:w-auto"
          >
            View Portfolio
          </a>
        </div>
        <p className="mt-4 text-sm font-semibold text-white">AI Order Workflow from $500</p>
        <p className="mt-1 text-xs text-slate-400">
          Based in Lahore, remote-first · Response within 24 hours
        </p>
      </section>
    </div>
  );
}
