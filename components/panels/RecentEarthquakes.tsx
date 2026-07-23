"use client";

import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAppStore } from "@/store/useAppStore";
import { useEarthquakes, getEarthquakeSeverity, type EarthquakeEvent } from "@/lib/api/earthquakes";
import { useRelativeTime } from "@/lib/time";

const SEVERITY_TEXT_CLASS = {
  green: "text-hazard-green",
  amber: "text-hazard-amber",
  orange: "text-hazard-orange",
  red: "text-hazard-red",
} as const;

const MAX_RECENT = 4;

function RecentItem({ event }: { event: EarthquakeEvent }) {
  const setSelectedEarthquakeId = useAppStore((s) => s.setSelectedEarthquakeId);
  const setSelectedLocation = useAppStore((s) => s.setSelectedLocation);
  const requestFocus = useAppStore((s) => s.requestFocus);
  const relativeTime = useRelativeTime(event.time);
  const severity = getEarthquakeSeverity(event.mag);

  return (
    <li>
      <button
        type="button"
        onClick={() => {
          setSelectedEarthquakeId(event.id);
          setSelectedLocation({ lat: event.lat, lng: event.lng, label: event.place });
          requestFocus();
        }}
        className="flex w-full items-center gap-2 text-left text-[13px]"
      >
        <span className={`shrink-0 font-mono font-tabular ${SEVERITY_TEXT_CLASS[severity]}`}>
          M{event.mag.toFixed(1)}
        </span>
        <span className="min-w-0 flex-1 truncate text-ink-dim hover:text-ink hover:underline">{event.place}</span>
        <span className="shrink-0 font-mono text-xs font-tabular text-ink-faint">{relativeTime}</span>
      </button>
    </li>
  );
}

export function RecentEarthquakes() {
  const timeWindow = useAppStore((s) => s.timeWindow);
  const minMagnitude = useAppStore((s) => s.minMagnitude);
  const { events, isPending, isError } = useEarthquakes(timeWindow, minMagnitude);

  if (isPending) {
    return (
      <Panel title="Recent Earthquakes">
        <div className="flex flex-col gap-2">
          {Array.from({ length: MAX_RECENT }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </div>
      </Panel>
    );
  }

  if (isError) {
    return (
      <Panel title="Recent Earthquakes">
        <p className="text-sm text-hazard-red">Unavailable.</p>
      </Panel>
    );
  }

  const recent = [...events].sort((a, b) => b.time - a.time).slice(0, MAX_RECENT);

  if (recent.length === 0) {
    return (
      <Panel title="Recent Earthquakes">
        <p className="text-xs text-ink-faint">None match your filters.</p>
      </Panel>
    );
  }

  return (
    <Panel title="Recent Earthquakes">
      <ul className="flex flex-col gap-2">
        {recent.map((event) => (
          <RecentItem key={event.id} event={event} />
        ))}
      </ul>
    </Panel>
  );
}
