"use client";

import { useAppStore } from "@/store/useAppStore";
import { Panel } from "@/components/ui/Panel";

export function MagnitudeFilter() {
  const minMagnitude = useAppStore((s) => s.minMagnitude);
  const setMinMagnitude = useAppStore((s) => s.setMinMagnitude);

  return (
    <Panel title="Magnitude">
      <input
        type="range"
        min={0}
        max={8}
        step={0.5}
        value={minMagnitude}
        onChange={(e) => setMinMagnitude(Number(e.target.value))}
        className="w-full accent-hazard-amber"
        aria-label="Minimum earthquake magnitude"
      />
      <p className="mt-2 font-mono text-sm font-tabular text-ink">
        M {minMagnitude.toFixed(1)} and above
      </p>
    </Panel>
  );
}
