import { useQuery } from "@tanstack/react-query";
import type { HazardSeverity } from "@/types";

export type EonetCategory = "wildfires" | "volcanoes" | "severeStorms";

export interface EonetTrackPoint {
  date: string;
  lat: number;
  lng: number;
  magnitudeValue: number | null;
  magnitudeUnit: string | null;
}

export interface EonetEvent {
  id: string;
  title: string;
  sourceUrl: string | null;
  track: EonetTrackPoint[];
}

interface EonetApiEvent {
  id: string;
  title: string;
  sources?: { id: string; url: string }[];
  geometry: {
    date: string;
    type: string;
    coordinates: [number, number];
    magnitudeValue: number | null;
    magnitudeUnit: string | null;
  }[];
}

interface EonetApiResponse {
  events: EonetApiEvent[];
}

export async function fetchEonetEvents(category: EonetCategory): Promise<EonetEvent[]> {
  const res = await fetch(`/api/eonet?category=${category}`);
  if (!res.ok) throw new Error(`EONET request failed (${res.status})`);
  const data: EonetApiResponse = await res.json();

  return data.events
    .filter((e) => e.geometry.length > 0)
    .map((e) => ({
      id: e.id,
      title: e.title,
      sourceUrl: e.sources?.[0]?.url ?? null,
      track: e.geometry.map((g) => ({
        date: g.date,
        lat: g.coordinates[1],
        lng: g.coordinates[0],
        magnitudeValue: g.magnitudeValue,
        magnitudeUnit: g.magnitudeUnit,
      })),
    }));
}

export function useEonetEvents(category: EonetCategory) {
  return useQuery({
    queryKey: ["eonet", category],
    queryFn: () => fetchEonetEvents(category),
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
}

export function latestTrackPoint(event: EonetEvent): EonetTrackPoint {
  return event.track[event.track.length - 1];
}

/** Saffir-Simpson-ish bucketing of a cyclone track point's wind speed (knots). */
export function windSpeedToSeverity(kts: number | null): HazardSeverity {
  if (kts === null) return "green";
  if (kts >= 96) return "red";
  if (kts >= 64) return "orange";
  if (kts >= 34) return "amber";
  return "green";
}

export function windSpeedToPointRadius(kts: number | null): number {
  if (kts === null) return 0.3;
  return Math.max(0.25, Math.min(0.8, kts * 0.0075));
}
