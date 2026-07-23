import { useQuery } from "@tanstack/react-query";
import type { HazardSeverity, TimeWindowId } from "@/types";

export interface EarthquakeEvent {
  id: string;
  mag: number;
  place: string;
  time: number;
  updated: number;
  tsunami: boolean;
  alert: string | null;
  depthKm: number;
  lat: number;
  lng: number;
  title: string;
  url: string;
}

interface UsgsFeature {
  id: string;
  properties: {
    mag: number | null;
    place: string | null;
    time: number;
    updated: number;
    tsunami: number;
    alert: string | null;
    type: string;
    title: string;
    url: string;
  };
  geometry: {
    coordinates: [number, number, number];
  };
}

interface UsgsFeatureCollection {
  features: UsgsFeature[];
}

// USGS serves separate feed files per magnitude floor — fetch the smallest one
// that still covers the current slider value instead of always pulling "all".
type FeedTier = "all" | "1.0" | "2.5" | "4.5";

function feedTierForMagnitude(minMagnitude: number): FeedTier {
  if (minMagnitude >= 4.5) return "4.5";
  if (minMagnitude >= 2.5) return "2.5";
  if (minMagnitude >= 1.0) return "1.0";
  return "all";
}

// Matches how often USGS itself regenerates each feed window.
const REFETCH_INTERVAL_MS: Record<TimeWindowId, number> = {
  hour: 60_000,
  day: 60_000,
  week: 5 * 60_000,
  month: 15 * 60_000,
};

export async function fetchEarthquakes(
  timeWindow: TimeWindowId,
  tier: FeedTier,
): Promise<EarthquakeEvent[]> {
  const url = `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${tier}_${timeWindow}.geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`USGS feed request failed (${res.status})`);
  const data: UsgsFeatureCollection = await res.json();

  return data.features
    .filter((f) => f.properties.type === "earthquake" && f.properties.mag !== null)
    .map((f) => ({
      id: f.id,
      mag: f.properties.mag as number,
      place: f.properties.place ?? "Unknown location",
      time: f.properties.time,
      updated: f.properties.updated,
      tsunami: f.properties.tsunami === 1,
      alert: f.properties.alert,
      depthKm: f.geometry.coordinates[2],
      lng: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
      title: f.properties.title,
      url: f.properties.url,
    }));
}

export function useEarthquakes(timeWindow: TimeWindowId, minMagnitude: number) {
  const tier = feedTierForMagnitude(minMagnitude);
  const query = useQuery({
    queryKey: ["earthquakes", timeWindow, tier],
    queryFn: () => fetchEarthquakes(timeWindow, tier),
    staleTime: REFETCH_INTERVAL_MS[timeWindow] / 2,
    refetchInterval: REFETCH_INTERVAL_MS[timeWindow],
  });

  const events = (query.data ?? []).filter((e) => e.mag >= minMagnitude);
  return { ...query, events };
}

export function getEarthquakeSeverity(mag: number): HazardSeverity {
  if (mag >= 7) return "red";
  if (mag >= 6) return "orange";
  if (mag >= 4.5) return "amber";
  return "green";
}

export function magnitudeToPointRadius(mag: number): number {
  return Math.max(0.18, Math.min(0.85, mag * 0.09));
}

export interface RingConfig {
  maxRadius: number;
  propagationSpeed: number;
  repeatPeriod: number;
  peakAlpha: number;
}

/** Bigger quakes pulse wider, faster, brighter, and more often — like a stronger radar signal. */
export function magnitudeToRingConfig(mag: number): RingConfig {
  return {
    maxRadius: Math.max(1.2, Math.min(6, mag * 0.85)),
    propagationSpeed: 1 + mag * 0.3,
    repeatPeriod: Math.max(450, 2000 - mag * 180),
    peakAlpha: Math.max(0.35, Math.min(0.95, 0.25 + mag * 0.09)),
  };
}
