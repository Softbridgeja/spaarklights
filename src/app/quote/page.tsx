import { QuoteBuilder } from "@/components/quote-builder";

export const metadata = {
  title: "Build Your System",
};

export default function QuotePage() {
  return (
    <div className="app-page">
      <div className="page-shell">
        <span className="eyebrow">Interactive energy planner</span>
        <h1 className="section-title !max-w-3xl">Build your provisional estimate.</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-[var(--text-muted)]">
          Add your current and planned appliances, roof conditions, and electrical panels to compare Starter, Future-Ready, and Full System options—then schedule a site visit before any deposit.
        </p>
        <div className="mt-8">
          <QuoteBuilder />
        </div>
      </div>
    </div>
  );
}
