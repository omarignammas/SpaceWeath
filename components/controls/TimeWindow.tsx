"use client";

import { TIME_WINDOWS } from "@/lib/constants";
import { useAppStore } from "@/store/useAppStore";
import { Panel } from "@/components/ui/Panel";

export function TimeWindow() {
  const timeWindow = useAppStore((s) => s.timeWindow);
  const setTimeWindow = useAppStore((s) => s.setTimeWindow);
  const current = TIME_WINDOWS.find((w) => w.id === timeWindow);

  return (
    <Panel title="Time window">
      <label className="sr-only" htmlFor="time-window-select">
        Time window
      </label>
      <select
        id="time-window-select"
        value={timeWindow}
        onChange={(e) => setTimeWindow(e.target.value as typeof timeWindow)}
        className="w-full appearance-none bg-transparent text-[15px] text-ink outline-none"
      >
        {TIME_WINDOWS.map((w) => (
          <option key={w.id} value={w.id} className="bg-panel">
            {w.label}
          </option>
        ))}
      </select>
      <p className="sr-only">{current?.label}</p>
    </Panel>
  );
}
