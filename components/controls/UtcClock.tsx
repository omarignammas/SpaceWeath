"use client";

import { useSyncExternalStore } from "react";

function formatUtc(date: Date) {
  const hh = date.getUTCHours().toString().padStart(2, "0");
  const mm = date.getUTCMinutes().toString().padStart(2, "0");
  return `${hh}:${mm}`;
}

function subscribe(callback: () => void) {
  const id = setInterval(callback, 15_000);
  return () => clearInterval(id);
}

function getSnapshot() {
  return formatUtc(new Date());
}

function getServerSnapshot() {
  return "--:--";
}

export function UtcClock() {
  const time = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <span className="shrink-0 font-mono text-sm font-tabular text-ink-dim">
      {time} UTC
    </span>
  );
}
