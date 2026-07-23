import { HazardFeed } from "@/components/panels/HazardFeed";

export function Ticker() {
  return (
    <div
      role="region"
      aria-label="Live event feed"
      className="flex items-center gap-6 overflow-x-auto border-t border-hairline bg-panel px-4 py-3 scroll-thin"
    >
      <span className="flex shrink-0 items-center gap-1.5 text-xs uppercase tracking-[0.12em] text-ink-dim">
        <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-hazard-red" />
        Live feed
      </span>
      <HazardFeed />
    </div>
  );
}
