"use client";

import { Panel } from "@/components/ui/Panel";
import { useAppStore } from "@/store/useAppStore";
import { useEarthquakes, getEarthquakeSeverity } from "@/lib/api/earthquakes";
import { useRelativeTime } from "@/lib/time";

const SEVERITY_TEXT_CLASS = {
  green: "text-hazard-green",
  amber: "text-hazard-amber",
  orange: "text-hazard-orange",
  red: "text-hazard-red",
} as const;

export function EventDetail() {
  const timeWindow = useAppStore((s) => s.timeWindow);
  const minMagnitude = useAppStore((s) => s.minMagnitude);
  const selectedEarthquakeId = useAppStore((s) => s.selectedEarthquakeId);
  const { events } = useEarthquakes(timeWindow, minMagnitude);

  const event = events.find((e) => e.id === selectedEarthquakeId) ?? null;
  const relativeTime = useRelativeTime(event?.time ?? 0);

  if (!event) {
    return (
      <Panel title="Selected event">
        <p className="text-sm text-ink-dim">
          Click an earthquake on the globe or the live feed below to see details.
        </p>
      </Panel>
    );
  }

  const severity = getEarthquakeSeverity(event.mag);
  const isAlert = event.tsunami || severity === "orange" || severity === "red";

  return (
    <Panel title="Selected event" tone={isAlert ? "alert" : "default"}>
      <p className={`font-mono text-lg font-tabular ${SEVERITY_TEXT_CLASS[severity]}`}>
        M {event.mag.toFixed(1)} · {Math.round(event.depthKm)} km depth
      </p>
      <p className="mt-1 text-sm text-ink">{event.place}</p>
      <p className="mt-1 text-xs text-ink-dim">{relativeTime}</p>
      {event.tsunami ? (
        <p className="mt-2 text-sm text-hazard-red">Tsunami advisory issued</p>
      ) : null}
      <a
        href={event.url}
        target="_blank"
        rel="noreferrer"
        className="mt-3 inline-block text-xs text-ink-dim underline decoration-hairline underline-offset-2 hover:text-ink"
      >
        View on USGS ↗
      </a>
    </Panel>
  );
}
