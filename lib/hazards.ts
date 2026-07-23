"use client";

import { useAppStore } from "@/store/useAppStore";
import { useEarthquakes } from "@/lib/api/earthquakes";
import { useEonetEvents, latestTrackPoint } from "@/lib/api/eonet";
import { useTsunamiAlerts } from "@/lib/api/gdacs";

export type UnifiedHazardKind = "earthquake" | "wildfire" | "volcano" | "tsunami" | "cyclone";

export interface UnifiedHazardPoint {
  id: string;
  kind: UnifiedHazardKind;
  label: string;
  lat: number;
  lng: number;
}

/** Flattens every active hazard source into one common shape — for cross-cutting features (safety zones, etc.) that don't care about each source's own fields. */
export function useAllHazardPoints(): UnifiedHazardPoint[] {
  const timeWindow = useAppStore((s) => s.timeWindow);
  const minMagnitude = useAppStore((s) => s.minMagnitude);
  const { events } = useEarthquakes(timeWindow, minMagnitude);
  const { data: wildfires = [] } = useEonetEvents("wildfires");
  const { data: volcanoes = [] } = useEonetEvents("volcanoes");
  const { data: cyclones = [] } = useEonetEvents("severeStorms");
  const { data: tsunamiAlerts = [] } = useTsunamiAlerts();

  return [
    ...events.map((e) => ({
      id: `eq-${e.id}`,
      kind: "earthquake" as const,
      label: `M${e.mag.toFixed(1)} ${e.place}`,
      lat: e.lat,
      lng: e.lng,
    })),
    ...wildfires.map((e) => {
      const p = latestTrackPoint(e);
      return { id: `wf-${e.id}`, kind: "wildfire" as const, label: `Wildfire — ${e.title}`, lat: p.lat, lng: p.lng };
    }),
    ...volcanoes.map((e) => {
      const p = latestTrackPoint(e);
      return { id: `vo-${e.id}`, kind: "volcano" as const, label: `Volcano — ${e.title}`, lat: p.lat, lng: p.lng };
    }),
    ...tsunamiAlerts.map((a) => ({
      id: `ts-${a.id}`,
      kind: "tsunami" as const,
      label: `Tsunami alert — ${a.name}`,
      lat: a.lat,
      lng: a.lng,
    })),
    ...cyclones.map((e) => {
      const p = latestTrackPoint(e);
      return { id: `cy-${e.id}`, kind: "cyclone" as const, label: e.title, lat: p.lat, lng: p.lng };
    }),
  ];
}
