// UI / app-level types. External API response types live alongside their
// fetchers as they're added in later phases (lib/api/*.ts).

export type HazardLayerId =
  | "earthquakes"
  | "tsunami"
  | "cyclones"
  | "wildfires"
  | "volcanoes";

export interface HazardLayerDef {
  id: HazardLayerId;
  label: string;
}

export type TimeWindowId = "hour" | "day" | "week" | "month";

export interface TimeWindowDef {
  id: TimeWindowId;
  label: string;
}

export type HazardSeverity = "green" | "amber" | "orange" | "red";

export interface SelectedLocation {
  lat: number;
  lng: number;
  label?: string;
}

export interface SafetyZone {
  id: string;
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
}
