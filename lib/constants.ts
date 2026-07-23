import type { HazardLayerDef, HazardSeverity, TimeWindowDef } from "@/types";

// Mirrors the --color-hazard-* custom properties in globals.css. Duplicated
// here because three.js (used by the globe) can't resolve CSS variables —
// it needs literal hex/rgb strings.
export const HAZARD_HEX: Record<HazardSeverity, string> = {
  green: "#3d9970",
  amber: "#e8a33d",
  orange: "#e2703a",
  red: "#d63b33",
};

// Fixed identity colors for hazard types that don't have a natural severity
// scale from their source data (unlike earthquakes/cyclones/tsunami, which
// are graded through HAZARD_HEX instead).
export const WILDFIRE_HEX = "#ff5a36";
export const VOLCANO_HEX = "#cc4a4a";

export const HAZARD_LAYERS: HazardLayerDef[] = [
  { id: "earthquakes", label: "Earthquakes" },
  { id: "tsunami", label: "Tsunami" },
  { id: "cyclones", label: "Cyclones" },
  { id: "wildfires", label: "Wildfires" },
  { id: "volcanoes", label: "Volcanoes" },
];

export const TIME_WINDOWS: TimeWindowDef[] = [
  { id: "hour", label: "Past hour" },
  { id: "day", label: "Past 24 hours" },
  { id: "week", label: "Past 7 days" },
  { id: "month", label: "Past 30 days" },
];
