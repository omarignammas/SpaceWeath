"use client";

import { useAppStore } from "@/store/useAppStore";
import { useEarthquakes, getEarthquakeSeverity, type EarthquakeEvent } from "@/lib/api/earthquakes";
import { useRelativeTime } from "@/lib/time";
import { Skeleton } from "@/components/ui/Skeleton";

const SEVERITY_TEXT_CLASS = {
  green: "text-hazard-green",
  amber: "text-hazard-amber",
  orange: "text-hazard-orange",
  red: "text-hazard-red",
} as const;

const MAX_TICKER_ITEMS = 25;

function TickerItem({ event }: { event: EarthquakeEvent }) {
  const setSelectedEarthquakeId = useAppStore((s) => s.setSelectedEarthquakeId);
  const setSelectedLocation = useAppStore((s) => s.setSelectedLocation);
  const requestFocus = useAppStore((s) => s.requestFocus);
  const relativeTime = useRelativeTime(event.time);
  const severity = getEarthquakeSeverity(event.mag);

  return (
    <li className="flex shrink-0 items-center gap-2 text-[15px]">
      <button
        type="button"
        onClick={() => {
          setSelectedEarthquakeId(event.id);
          setSelectedLocation({ lat: event.lat, lng: event.lng, label: event.place });
          requestFocus();
        }}
        className={`font-medium ${SEVERITY_TEXT_CLASS[severity]} hover:underline`}
      >
        M{event.mag.toFixed(1)} {event.place}
      </button>
      <span className="font-mono text-sm font-tabular text-ink-dim">{relativeTime}</span>
    </li>
  );
}

export function HazardFeed() {
  const timeWindow = useAppStore((s) => s.timeWindow);
  const minMagnitude = useAppStore((s) => s.minMagnitude);
  const { events, isPending, isError } = useEarthquakes(timeWindow, minMagnitude);

  if (isPending) {
    return (
      <div className="flex items-center gap-6">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-40" />
        ))}
      </div>
    );
  }

  if (isError) {
    return <p className="text-[15px] text-hazard-red">Live feed unavailable.</p>;
  }

  if (events.length === 0) {
    return <p className="text-[15px] text-ink-dim">No recent earthquakes match your filters.</p>;
  }

  const items = [...events].sort((a, b) => b.time - a.time).slice(0, MAX_TICKER_ITEMS);

  return (
    <ul className="flex items-center gap-6 whitespace-nowrap">
      {items.map((event) => (
        <TickerItem key={event.id} event={event} />
      ))}
    </ul>
  );
}
