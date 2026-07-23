import { useQuery } from "@tanstack/react-query";
import type { HazardSeverity } from "@/types";

export interface TsunamiAlert {
  id: string;
  name: string;
  lat: number;
  lng: number;
  alertLevel: "Green" | "Orange" | "Red";
  country: string | null;
  fromDate: string;
  reportUrl: string | null;
}

interface GdacsFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    eventid: number;
    eventname?: string;
    name?: string;
    alertlevel?: string;
    country?: string;
    fromdate: string;
    url?: { report?: string };
  };
}

interface GdacsResponse {
  features: GdacsFeature[];
}

export async function fetchTsunamiAlerts(): Promise<TsunamiAlert[]> {
  const res = await fetch("/api/gdacs");
  if (!res.ok) throw new Error(`GDACS request failed (${res.status})`);
  const data: GdacsResponse = await res.json();

  return data.features.map((f) => ({
    id: String(f.properties.eventid),
    name: f.properties.eventname || f.properties.name || "Tsunami alert",
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
    alertLevel: (f.properties.alertlevel as TsunamiAlert["alertLevel"]) ?? "Green",
    country: f.properties.country ?? null,
    fromDate: f.properties.fromdate,
    reportUrl: f.properties.url?.report ?? null,
  }));
}

export function useTsunamiAlerts() {
  return useQuery({
    queryKey: ["gdacs", "tsunami"],
    queryFn: fetchTsunamiAlerts,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
}

export function gdacsAlertToSeverity(level: TsunamiAlert["alertLevel"]): HazardSeverity {
  if (level === "Red") return "red";
  if (level === "Orange") return "orange";
  return "green";
}
