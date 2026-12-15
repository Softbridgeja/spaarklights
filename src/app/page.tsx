import Link from "next/link";
import {
  ArrowRight,
  BatteryCharging,
  CalendarCheck2,
  CheckCircle2,
  CloudSun,
  Gauge,
  HousePlug,
  ScanLine,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sun,
  Zap,
} from "lucide-react";

const solutions = [
  {
    icon: Sun,
    title: "Solar systems",
    copy: "Right-sized panels, batteries and inverters with a clear path to expand as your energy needs grow.",
    stat: "Designed around your real usage",
  },
  {
    icon: HousePlug,
    title: "Electrical",
    copy: "Panel upgrades, multi-unit distribution, transfer switches and protection for homes and businesses.",
    stat: "Verified before installation",
  },
  {
    icon: Snowflake,
    title: "Air conditioning",
    copy: "Inverter cooling sized alongside your electrical load and backup priorities.",
    stat: "Comfort without surprises",
  },
];

const steps = [
  {
    number: "01",
    title: "Tell us how you live",
    copy: "Pick your current and planned appliances, daily usage hours, roof details and electrical panels.",
  },
  {
    number: "02",
    title: "Compare smart options",
    copy: "See Starter, Future-Ready and Full System packages update live with phased expansion costs.",
  },
  {
    number: "03",
    title: "Verify on site first",
    copy: "A licensed technician inspects your roof, shade and breaker panels before any deposit is requested.",
  },
  {
    number: "04",
    title: "Approve and track",
    copy: "Confirm by deposit, approved PO or account terms, then track installation from your SPAARK portal.",
  },
];

export default function Home() {
  return (
    <>
      <section className="overflow-hidden bg-[var(--bg)] py-10 sm:py-16 lg:py-20">
        <div className="page-shell grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative z-10">
            <span className="eyebrow">Energy, designed around you</span>
            <h1 className="mt-5 max-w-[760px] text-[clamp(3.3rem,8vw,7.1rem)] font-[650] leading-[0.86] tracking-[-0.075em]">
              Power what&apos;s <span className="text-[#3c6a63]">next.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-[var(--text-muted)] sm:text-xl">
              Build a smarter solar, electrical or cooling system from the appliances you use today and the upgrades you plan tomorrow.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/quote" className="button-primary">
                Build my system <ArrowRight size={18} />
              </Link>
              <Link href="/sales" className="button-secondary">
                Assisted advisor mode
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#3d746b]" /> Instant provisional estimate
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#3d746b]" /> Site visit before deposit
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={17} className="text-[#3d746b]" /> One Softbridge login
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[560px] lg:mx-0">
            <div className="absolute -left-10 top-16 size-48 rounded-full border-[32px] border-[var(--accent)] opacity-80" />
            <div className="relative ml-auto min-h-[540px] w-[88%] overflow-hidden rounded-[2.25rem] bg-[var(--surface-strong)] p-6 text-white shadow-2xl shadow-[#183b35]/20 sm:p-8">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">
                  Live system preview
                </span>
                <Sun size={24} className="text-[var(--accent)]" />
              </div>
              <div className="mt-10">
                <p className="text-sm text-white/50">Estimated daily use</p>
                <div className="mt-2 flex items-end gap-2">
                  <strong className="text-6xl font-semibold tracking-[-0.07em]">18.6</strong>
                  <span className="pb-2 text-sm text-white/55">kWh / day</span>
                </div>
              </div>
              <div className="mt-8 grid h-32 grid-cols-7 items-end gap-2">
                {[45, 68, 50, 88, 72, 96, 62].map((height, index) => (
                  <div key={index} className="flex h-full items-end rounded-full bg-white/5 p-1">
                    <div
                      className="w-full rounded-full bg-[var(--accent)]"
                      style={{ height: `${height}%`, opacity: 0.55 + index * 0.06 }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-8 rounded-[1.5rem] bg-white p-5 text-[var(--text)]">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#52736d]">
                      Future-ready
                    </p>
                    <p className="mt-2 text-2xl font-bold tracking-[-0.04em]">10 kW hybrid</p>
                    <p className="mt-1 text-sm text-[var(--text-muted)]">
                      Start with 1 battery, expand to 3 later
                    </p>
                  </div>
                  <div className="grid size-12 place-items-center rounded-full bg-[#edf4cf] text-[#345d56]">
                    <BatteryCharging size={23} />
                  </div>
                </div>
                <div className="mt-5 flex items-center gap-3 border-t border-[var(--border)] pt-4 text-sm">
                  <span className="font-bold">92%</span>
                  <span className="text-[var(--text-muted)]">of your home covered</span>
                </div>
              </div>
            </div>
            <div className="absolute -left-2 bottom-20 z-10 rounded-2xl bg-[var(--accent)] p-4 shadow-xl sm:-left-12">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-full bg-[var(--surface-strong)] text-white">
                  <Sparkles size={19} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#3c5422]">
                    Smart advice
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#0b1f3a]">Ready to expand later</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="solutions" className="py-20 sm:py-28">
        <div className="page-shell">
          <span className="eyebrow">One connected plan</span>
          <div className="mt-3 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <h2 className="section-title">Better systems start with the whole picture.</h2>
            <p className="max-w-sm text-base leading-7 text-[var(--text-muted)]">
              We plan the power, protection and comfort together, so every component works as one system.
            </p>
          </div>
          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {solutions.map((solution, index) => (
              <article
                key={solution.title}
                className={`card min-h-[340px] p-7 sm:p-8 ${index === 1 ? "bg-[#fff4db]" : ""}`}
              >
                <div className="grid size-12 place-items-center rounded-full bg-[var(--surface-strong)] text-[var(--accent)]">
                  <solution.icon size={23} strokeWidth={1.8} />
                </div>
                <h3 className="mt-14 text-3xl font-semibold tracking-[-0.045em]">{solution.title}</h3>
                <p className="mt-4 leading-7 text-[var(--text-muted)]">{solution.copy}</p>
                <div className="mt-8 border-t border-black/10 pt-5 text-sm font-semibold text-[#41665f]">
                  {solution.stat}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--surface-strong)] py-20 text-white sm:py-28">
        <div className="page-shell grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <span className="eyebrow !text-[var(--accent)]">Sizing intelligence</span>
            <h2 className="mt-5 text-[clamp(2.5rem,6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.065em]">
              Advice that grows with you.
            </h2>
            <p className="mt-7 max-w-lg text-lg leading-8 text-white/65">
              Our planner balances peak load, daily energy, backup time, roof conditions, multi-panel electrical layouts and future appliances, then shows the tradeoffs clearly.
            </p>
            <Link href="/quote" className="button-light mt-8">
              Try the live planner <ArrowRight size={18} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: Gauge,
                title: "Real appliance loads",
                copy: "See kW and kWh requirements change live as you add inverter ACs, fridges, stoves and usage hours.",
              },
              {
                icon: CloudSun,
                title: "Roof and weather",
                copy: "Adjust output for parish sunlight, rainfall patterns, shade, roof slope and uploaded roof photos.",
              },
              {
                icon: ScanLine,
                title: "Multi-panel electrical",
                copy: "Plan for 1-, 2- or 3-family homes, separate meters, phases, breaker ratings and critical circuits.",
              },
              {
                icon: BatteryCharging,
                title: "Phased expansion",
                copy: "Install a 10 kW inverter today and add batteries or panels over time without replacing core gear.",
              },
            ].map((item) => (
              <article
                key={item.title}
                className="rounded-[1.5rem] border border-white/10 bg-white/[0.06] p-6"
              >
                <item.icon size={26} className="text-[var(--accent)]" />
                <h3 className="mt-8 text-xl font-semibold">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-white/60">{item.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 sm:py-28">
        <div className="page-shell">
          <span className="eyebrow">A safer path to yes</span>
          <h2 className="section-title">Estimate now. Verify before you commit.</h2>
          <div className="mt-14 grid gap-px overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--border)] md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <article key={step.number} className="min-h-[260px] bg-[var(--surface)] p-6 sm:p-7">
                <span className="font-mono text-sm font-bold text-[#55736e]">{step.number}</span>
                <h3 className="mt-12 text-2xl font-semibold tracking-[-0.04em]">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">{step.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="pb-20 sm:pb-28">
        <div className="page-shell">
          <div className="relative overflow-hidden rounded-[2rem] bg-[var(--accent)] px-6 py-14 sm:px-12 sm:py-16 lg:px-16">
            <div className="absolute right-[-3rem] top-[-6rem] size-64 rounded-full border-[45px] border-[#1e63d6]/10" />
            <div className="relative z-10 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#47612f]">
                  Start with a clear answer
                </p>
                <h2 className="mt-3 max-w-3xl text-[clamp(2.4rem,6vw,5rem)] font-semibold leading-[0.94] tracking-[-0.065em] text-[#0b1f3a]">
                  What can your ideal system power?
                </h2>
                <div className="mt-7 flex flex-wrap gap-4 text-sm font-semibold text-[#334628]">
                  <span className="inline-flex items-center gap-2">
                    <CalendarCheck2 size={18} /> Site visit before deposit
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck size={18} /> Technician-verified design
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Zap size={18} /> Upgrade-ready options
                  </span>
                </div>
              </div>
              <Link href="/quote" className="button-primary whitespace-nowrap">
                Build my estimate <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
