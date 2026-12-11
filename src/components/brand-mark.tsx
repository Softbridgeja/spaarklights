import { Zap } from "lucide-react";

export function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5" aria-label="SPAARK Lights Electric">
      <span
        className={`grid size-9 place-items-center rounded-full ${
          inverse ? "bg-[var(--accent)] text-[var(--accent-fg)]" : "bg-[var(--primary-action)] text-white"
        }`}
      >
        <Zap size={18} fill="currentColor" strokeWidth={1.8} />
      </span>
      <span className="leading-none">
        <span className={`block text-[1.1rem] font-black tracking-[0.12em] ${inverse ? "text-white" : ""}`}>
          SPAARK
        </span>
        <span
          className={`mt-1 block text-[0.56rem] font-bold tracking-[0.2em] ${
            inverse ? "text-white/60" : "text-[var(--text-muted)]"
          }`}
        >
          LIGHTS ELECTRIC
        </span>
      </span>
    </span>
  );
}
