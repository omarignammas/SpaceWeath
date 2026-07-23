import type { ReactNode } from "react";

interface PanelProps {
  title?: string;
  children: ReactNode;
  className?: string;
  tone?: "default" | "alert";
}

export function Panel({ title, children, className = "", tone = "default" }: PanelProps) {
  const toneClasses =
    tone === "alert"
      ? "bg-hazard-red/10 border-hazard-red/40"
      : "bg-panel border-hairline";

  return (
    <section className={`border ${toneClasses} ${className}`}>
      {title ? (
        <h2 className="px-4 pt-3 text-xs font-medium uppercase tracking-[0.12em] text-ink-dim">
          {title}
        </h2>
      ) : null}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function PanelLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-xs uppercase tracking-[0.12em] text-ink-dim">
      {children}
    </div>
  );
}
