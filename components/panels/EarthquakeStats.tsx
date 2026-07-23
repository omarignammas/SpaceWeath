"use client";

import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppStore } from "@/store/useAppStore";
import { useEarthquakes, getEarthquakeSeverity } from "@/lib/api/earthquakes";
import { TIME_WINDOWS } from "@/lib/constants";
import type { HazardSeverity } from "@/types";

const SEVERITY_ORDER: HazardSeverity[] = ["green", "amber", "orange", "red"];

const SEVERITY_LABEL: Record<HazardSeverity, string> = {
  green: "Minor",
  amber: "Moderate",
  orange: "Strong",
  red: "Major",
};

const SEVERITY_DOT_CLASS: Record<HazardSeverity, string> = {
  green: "bg-hazard-green",
  amber: "bg-hazard-amber",
  orange: "bg-hazard-orange",
  red: "bg-hazard-red",
};

const SEVERITY_TEXT_CLASS: Record<HazardSeverity, string> = {
  green: "text-hazard-green",
  amber: "text-hazard-amber",
  orange: "text-hazard-orange",
  red: "text-hazard-red",
};

export function EarthquakeStats() {
  const timeWindow = useAppStore((s) => s.timeWindow);
  const minMagnitude = useAppStore((s) => s.minMagnitude);
  const setSelectedEarthquakeId = useAppStore((s) => s.setSelectedEarthquakeId);
  const setSelectedLocation = useAppStore((s) => s.setSelectedLocation);
  const requestFocus = useAppStore((s) => s.requestFocus);
  const { events, isPending, isError } = useEarthquakes(timeWindow, minMagnitude);

  const windowLabel = TIME_WINDOWS.find((w) => w.id === timeWindow)?.label.toLowerCase() ?? "";

  if (isPending) {
    return (
      <Panel title="Summary">
        <Skeleton className="h-7 w-12" />
        <Skeleton className="mt-2 h-4 w-32" />
        <div className="mt-3 flex gap-4">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
        </div>
      </Panel>
    );
  }

  if (isError) {
    return (
      <Panel title="Summary">
        <p className="text-sm text-hazard-red">Stats unavailable.</p>
      </Panel>
    );
  }

  const counts: Record<HazardSeverity, number> = { green: 0, amber: 0, orange: 0, red: 0 };
  let strongest = events[0] ?? null;
  for (const event of events) {
    counts[getEarthquakeSeverity(event.mag)] += 1;
    if (strongest && event.mag > strongest.mag) strongest = event;
  }

  return (
    <Panel title="Summary">
      <p className="font-mono text-2xl font-tabular text-ink">{events.length}</p>
      <p className="text-sm text-ink-dim">earthquakes · {windowLabel}</p>

      {events.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {SEVERITY_ORDER.filter((sev) => counts[sev] > 0).map((sev) => (
            <span key={sev} className="flex items-center gap-1.5 text-sm">
              <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${SEVERITY_DOT_CLASS[sev]}`} />
              <span className="font-mono font-tabular text-ink">{counts[sev]}</span>
              <span className="text-ink-dim">{SEVERITY_LABEL[sev]}</span>
            </span>
          ))}
        </div>
      ) : null}

      {strongest ? (
        <button
          type="button"
          onClick={() => {
            setSelectedEarthquakeId(strongest!.id);
            setSelectedLocation({ lat: strongest!.lat, lng: strongest!.lng, label: strongest!.place });
            requestFocus();
          }}
          className="mt-3 block text-left text-sm"
        >
          <span className="text-ink-dim">Strongest </span>
          <span className={`font-medium ${SEVERITY_TEXT_CLASS[getEarthquakeSeverity(strongest.mag)]} hover:underline`}>
            M{strongest.mag.toFixed(1)} {strongest.place}
          </span>
        </button>
      ) : null}
    </Panel>
  );
}
