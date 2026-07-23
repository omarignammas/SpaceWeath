"use client";

import { useState } from "react";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { useAppStore } from "@/store/useAppStore";
import { useWeather } from "@/lib/api/weather";
import { getWmoInfo } from "@/lib/wmo";

const CHART_WIDTH = 280;
const CHART_HEIGHT = 46;
const Y_TOP = 6;
const Y_BOTTOM = 40;

function dayLabel(date: string, index: number) {
  if (index === 0) return "Today";
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" });
}

export function ForecastChart() {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const selectedLocation = useAppStore((s) => s.selectedLocation);
  const { data, isPending, isError } = useWeather(selectedLocation?.lat, selectedLocation?.lng);

  if (!selectedLocation) return null;

  if (isError) {
    return (
      <Panel title="7-Day Forecast">
        <p className="text-sm text-hazard-red">Couldn&apos;t load forecast data.</p>
      </Panel>
    );
  }

  if (isPending || !data) {
    return (
      <Panel title="7-Day Forecast">
        <Skeleton className="mt-1 h-14 w-full" />
        <div className="mt-2 flex gap-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1.5 py-1">
              <Skeleton className="h-2.5 w-6" />
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-2.5 w-5" />
            </div>
          ))}
        </div>
      </Panel>
    );
  }

  const days = data.daily;
  const highs = days.map((d) => d.tempMax);
  const lows = days.map((d) => d.tempMin);
  const max = Math.max(...highs);
  const min = Math.min(...lows);
  const span = max - min || 1;

  const dayX = (i: number) => (i + 0.5) * (CHART_WIDTH / days.length);
  const highY = (value: number) => Y_BOTTOM - ((value - min) / span) * (Y_BOTTOM - Y_TOP);

  const linePoints = days.map((d, i) => `${dayX(i)},${highY(d.tempMax)}`).join(" ");
  const active = hoverIndex !== null ? days[hoverIndex] : null;

  return (
    <Panel title="7-Day Forecast">
      <div className="relative">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="mt-1 h-14 w-full"
          preserveAspectRatio="none"
          aria-hidden
        >
          {hoverIndex !== null ? (
            <line
              x1={dayX(hoverIndex)}
              y1={0}
              x2={dayX(hoverIndex)}
              y2={CHART_HEIGHT}
              stroke="var(--color-hairline)"
              strokeWidth={1}
            />
          ) : null}
          <polyline
            points={linePoints}
            fill="none"
            stroke="var(--color-sky)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {hoverIndex !== null ? (
            <circle
              cx={dayX(hoverIndex)}
              cy={highY(days[hoverIndex].tempMax)}
              r={4}
              fill="var(--color-sky)"
              stroke="var(--color-panel)"
              strokeWidth={2}
            />
          ) : null}
        </svg>

        {active ? (
          <div
            className="pointer-events-none absolute bottom-full z-10 mb-1 -translate-x-1/2 whitespace-nowrap border border-hairline bg-base px-2 py-1 text-xs text-ink-dim"
            style={{ left: `${(dayX(hoverIndex!) / CHART_WIDTH) * 100}%` }}
          >
            {dayLabel(active.date, hoverIndex!)} · {getWmoInfo(active.weatherCode).label} ·{" "}
            <span className="font-mono font-tabular text-ink">{Math.round(active.tempMax)}°</span>/
            <span className="font-mono font-tabular">{Math.round(active.tempMin)}°</span>
          </div>
        ) : null}
      </div>

      <div className="mt-2 flex">
        {days.map((d, i) => {
          const condition = getWmoInfo(d.weatherCode);
          const isActive = i === hoverIndex;
          return (
            <button
              key={d.date}
              type="button"
              onMouseEnter={() => setHoverIndex(i)}
              onMouseLeave={() => setHoverIndex(null)}
              onFocus={() => setHoverIndex(i)}
              onBlur={() => setHoverIndex(null)}
              aria-label={`${dayLabel(d.date, i)}, ${condition.label}, high ${Math.round(d.tempMax)}°, low ${Math.round(d.tempMin)}°`}
              className="flex flex-1 flex-col items-center gap-1 py-1 text-center"
            >
              <span className={`text-[10px] uppercase tracking-[0.06em] ${isActive ? "text-ink" : "text-ink-dim"}`}>
                {dayLabel(d.date, i)}
              </span>
              <WeatherIcon id={condition.icon} className={`h-4 w-4 ${isActive ? "text-ink" : "text-ink-dim"}`} />
              <span className="font-mono text-[11px] font-tabular text-ink">{Math.round(d.tempMax)}°</span>
              <span className="font-mono text-[10px] font-tabular text-ink-dim">{Math.round(d.tempMin)}°</span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
