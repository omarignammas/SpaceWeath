"use client";

import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { WeatherIcon } from "@/components/ui/WeatherIcon";
import { useAppStore } from "@/store/useAppStore";
import { useWeather } from "@/lib/api/weather";
import { getWmoInfo } from "@/lib/wmo";

export function LocationWeather() {
  const selectedLocation = useAppStore((s) => s.selectedLocation);
  const { data, isPending, isError } = useWeather(selectedLocation?.lat, selectedLocation?.lng);

  const locationLabel =
    selectedLocation?.label ??
    (selectedLocation ? `${selectedLocation.lat.toFixed(2)}°, ${selectedLocation.lng.toFixed(2)}°` : "No location selected");

  if (!selectedLocation) {
    return (
      <Panel>
        <p className="text-sm text-ink-dim">Search a city or click the globe to pick a location.</p>
      </Panel>
    );
  }

  if (isError) {
    return (
      <Panel>
        <p className="text-[15px] text-ink-dim">{locationLabel}</p>
        <p className="mt-1 text-sm text-hazard-red">Couldn&apos;t load weather data.</p>
      </Panel>
    );
  }

  if (isPending || !data) {
    return (
      <Panel>
        <p className="truncate text-[15px] text-ink-dim">{locationLabel}</p>
        <div className="mt-1 flex items-center gap-3">
          <Skeleton className="h-9 w-9 shrink-0" />
          <Skeleton className="h-10 w-24" />
        </div>
        <Skeleton className="mt-2 h-4 w-48" />
      </Panel>
    );
  }

  const condition = getWmoInfo(data.current.weatherCode);

  return (
    <Panel>
      <p className="truncate text-[15px] text-ink-dim">{locationLabel}</p>
      <div className="mt-1 flex items-center gap-3">
        <WeatherIcon id={condition.icon} className="h-9 w-9 shrink-0 text-sky" />
        <p className="font-mono text-4xl font-tabular text-ink">
          {Math.round(data.current.temperature)}°C
        </p>
      </div>
      <p className="mt-1 text-sm text-ink-dim">
        {condition.label} · feels{" "}
        <span className="font-mono font-tabular">{Math.round(data.current.apparentTemperature)}°</span> ·
        humidity <span className="font-mono font-tabular">{Math.round(data.current.humidity)}%</span>
      </p>
    </Panel>
  );
}
