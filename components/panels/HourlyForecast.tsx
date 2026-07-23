"use client";

import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { useAppStore } from "@/store/useAppStore";
import { useWeather, type HourlyForecastPoint } from "@/lib/api/weather";
import { getWmoInfo } from "@/lib/wmo";

const RAIN_CHANCE_THRESHOLD = 20;

function hourLabel(point: HourlyForecastPoint, isNow: boolean) {
  if (isNow) return "Now";
  return point.time.slice(11, 16);
}

export function HourlyForecast() {
  const selectedLocation = useAppStore((s) => s.selectedLocation);
  const { data, isPending, isError } = useWeather(selectedLocation?.lat, selectedLocation?.lng);

  if (!selectedLocation) return null;

  if (isError) {
    return (
      <Panel title="Today, Hour by Hour">
        <p className="text-sm text-hazard-red">Couldn&apos;t load hourly data.</p>
      </Panel>
    );
  }

  if (isPending || !data) {
    return (
      <Panel title="Today, Hour by Hour">
        <div className="flex gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex shrink-0 flex-col items-center gap-1.5">
              <Skeleton className="h-2.5 w-8" />
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-2.5 w-6" />
            </div>
          ))}
        </div>
      </Panel>
    );
  }

  if (data.hourlyToday.length === 0) {
    return (
      <Panel title="Today, Hour by Hour">
        <p className="text-xs text-ink-faint">No more hours left in today.</p>
      </Panel>
    );
  }

  return (
    <Panel title="Today, Hour by Hour">
      <div className="flex gap-4 overflow-x-auto pb-1 scroll-thin">
        {data.hourlyToday.map((point, i) => {
          const condition = getWmoInfo(point.weatherCode);
          const showRainChance = point.precipitationProbability >= RAIN_CHANCE_THRESHOLD;
          return (
            <div key={point.time} className="flex shrink-0 flex-col items-center gap-1 text-center">
              <span className={`text-[10px] uppercase tracking-[0.06em] ${i === 0 ? "text-ink" : "text-ink-dim"}`}>
                {hourLabel(point, i === 0)}
              </span>
              <WeatherIcon id={condition.icon} className="h-4 w-4 text-ink-dim" />
              <span className="font-mono text-[11px] font-tabular text-ink">{Math.round(point.temperature)}°</span>
              <span className="h-3 font-mono text-[10px] font-tabular text-sky">
                {showRainChance ? `${Math.round(point.precipitationProbability)}%` : ""}
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
