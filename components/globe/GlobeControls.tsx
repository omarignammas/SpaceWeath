"use client";

import { useAppStore } from "@/store/useAppStore";

function ControlButton({
  label,
  pressed,
  onClick,
}: {
  label: string;
  pressed?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`border px-3 py-1.5 text-[13px] transition-colors ${
        pressed
          ? "border-ink-dim/60 bg-white/10 text-ink"
          : "border-hairline bg-white/[0.03] text-ink-dim hover:text-ink"
      }`}
    >
      {label}
    </button>
  );
}

export function GlobeControls() {
  const autoRotate = useAppStore((s) => s.autoRotate);
  const toggleAutoRotate = useAppStore((s) => s.toggleAutoRotate);
  const nightLayer = useAppStore((s) => s.nightLayer);
  const toggleNightLayer = useAppStore((s) => s.toggleNightLayer);
  const selectedLocation = useAppStore((s) => s.selectedLocation);
  const requestFocus = useAppStore((s) => s.requestFocus);

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <ControlButton label="Auto-rotate" pressed={autoRotate} onClick={toggleAutoRotate} />
      <button
        type="button"
        onClick={requestFocus}
        disabled={!selectedLocation}
        className="border border-hairline bg-white/[0.03] px-3 py-1.5 text-[13px] text-ink-dim transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink-dim"
      >
        Zoom to region
      </button>
      <ControlButton label="Night layer" pressed={nightLayer} onClick={toggleNightLayer} />
    </div>
  );
}
