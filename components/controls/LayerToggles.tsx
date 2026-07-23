"use client";

import { HAZARD_LAYERS } from "@/lib/constants";
import { useAppStore } from "@/store/useAppStore";
import { useEarthquakes } from "@/lib/api/earthquakes";
import { useEonetEvents } from "@/lib/api/eonet";
import { useTsunamiAlerts } from "@/lib/api/gdacs";
import { Panel } from "@/components/ui/Panel";
import { HazardIcon } from "@/components/ui/HazardIcon";
import type { HazardLayerId } from "@/types";

// Literal Tailwind arbitrary-value classes (not built from a JS hex constant)
// so the build-time class scanner can actually find and generate them.
const LAYER_ACTIVE_CLASS: Record<HazardLayerId, string> = {
  earthquakes: "text-[#e8a33d]",
  tsunami: "text-[#2ec4d6]",
  cyclones: "text-[#9d6fd1]",
  wildfires: "text-[#ff5a36]",
  volcanoes: "text-[#cc4a4a]",
};

const LAYER_HOVER_CLASS: Record<HazardLayerId, string> = {
  earthquakes: "group-hover:text-[#e8a33d]",
  tsunami: "group-hover:text-[#2ec4d6]",
  cyclones: "group-hover:text-[#9d6fd1]",
  wildfires: "group-hover:text-[#ff5a36]",
  volcanoes: "group-hover:text-[#cc4a4a]",
};

export function LayerToggles() {
  const activeLayers = useAppStore((s) => s.activeLayers);
  const toggleLayer = useAppStore((s) => s.toggleLayer);
  const timeWindow = useAppStore((s) => s.timeWindow);
  const minMagnitude = useAppStore((s) => s.minMagnitude);

  const { events } = useEarthquakes(timeWindow, minMagnitude);
  const { data: wildfires } = useEonetEvents("wildfires");
  const { data: volcanoes } = useEonetEvents("volcanoes");
  const { data: cyclones } = useEonetEvents("severeStorms");
  const { data: tsunamiAlerts } = useTsunamiAlerts();

  const counts: Partial<Record<HazardLayerId, number>> = {
    earthquakes: events.length,
    tsunami: tsunamiAlerts?.length,
    cyclones: cyclones?.length,
    wildfires: wildfires?.length,
    volcanoes: volcanoes?.length,
  };

  return (
    <Panel title="Hazard layers">
      <ul className="flex flex-col gap-1">
        {HAZARD_LAYERS.map((layer) => {
          const active = activeLayers.has(layer.id);
          const count = counts[layer.id];
          return (
            <li key={layer.id}>
              <button
                type="button"
                onClick={() => toggleLayer(layer.id)}
                aria-pressed={active}
                className={`group flex w-full items-center gap-2.5 rounded-sm px-1.5 py-1.5 text-left text-[15px] transition-colors hover:bg-white/5 ${
                  active ? "text-ink" : "text-ink-faint hover:text-ink-dim"
                }`}
              >
                <HazardIcon
                  id={layer.id}
                  className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                    active ? LAYER_ACTIVE_CLASS[layer.id] : `text-ink-faint ${LAYER_HOVER_CLASS[layer.id]}`
                  }`}
                />
                {layer.label}
                {count !== undefined ? (
                  <span className="ml-auto font-mono text-xs font-tabular text-ink-faint">{count}</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
