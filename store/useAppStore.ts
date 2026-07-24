import { create } from "zustand";
import type { HazardLayerId, SafetyZone, SelectedLocation, TimeWindowId } from "@/types";

const SAFETY_ZONES_STORAGE_KEY = "terra-watch:safety-zones";
const THEME_STORAGE_KEY = "terra-watch:theme";

export type Theme = "dark" | "light";

function persistSafetyZones(zones: SafetyZone[]) {
  try {
    localStorage.setItem(SAFETY_ZONES_STORAGE_KEY, JSON.stringify(zones));
  } catch {
    // Storage unavailable (private browsing, quota, etc.) — zones just won't persist.
  }
}

// The `data-theme` attribute drives all the CSS custom properties (see
// globals.css); an inline bootstrap script in layout.tsx sets it before
// first paint using this same storage key, so this only needs to keep it in
// sync on subsequent toggles.
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage unavailable — theme just won't persist across reloads.
  }
}

interface AppState {
  /** Defaults to "dark" to match SSR output; corrected client-side from
   *  the DOM (already set by the inline bootstrap script) on mount — see
   *  Providers.tsx. */
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;

  activeLayers: Set<HazardLayerId>;
  toggleLayer: (id: HazardLayerId) => void;

  minMagnitude: number;
  setMinMagnitude: (mag: number) => void;

  timeWindow: TimeWindowId;
  setTimeWindow: (window: TimeWindowId) => void;

  autoRotate: boolean;
  toggleAutoRotate: () => void;

  nightLayer: boolean;
  toggleNightLayer: () => void;

  selectedLocation: SelectedLocation | null;
  setSelectedLocation: (location: SelectedLocation | null) => void;

  /** Bumped to signal the globe should fly to `selectedLocation`. */
  focusSignal: number;
  requestFocus: () => void;

  selectedEarthquakeId: string | null;
  setSelectedEarthquakeId: (id: string | null) => void;

  searchQuery: string;
  setSearchQuery: (query: string) => void;

  /** Empty until hydrated client-side from localStorage — see SafetyZones.tsx. */
  safetyZones: SafetyZone[];
  setSafetyZones: (zones: SafetyZone[]) => void;
  addSafetyZone: (zone: Omit<SafetyZone, "id">) => void;
  removeSafetyZone: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  theme: "dark",
  // The night layer (globe city-lights texture) relies on a dark surface to
  // read correctly — switching to light mode turns it off automatically so
  // it can't be left showing against a bright globe background.
  setTheme: (theme) =>
    set((state) => {
      applyTheme(theme);
      return { theme, nightLayer: theme === "light" ? false : state.nightLayer };
    }),
  toggleTheme: () =>
    set((state) => {
      const next: Theme = state.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      return { theme: next, nightLayer: next === "light" ? false : state.nightLayer };
    }),

  activeLayers: new Set<HazardLayerId>([
    "earthquakes",
    "tsunami",
    "cyclones",
    "wildfires",
    "volcanoes",
  ]),
  toggleLayer: (id) =>
    set((state) => {
      const next = new Set(state.activeLayers);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return { activeLayers: next };
    }),

  minMagnitude: 3.0,
  setMinMagnitude: (mag) => set({ minMagnitude: mag }),

  timeWindow: "day",
  setTimeWindow: (window) => set({ timeWindow: window }),

  autoRotate: true,
  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),

  nightLayer: true,
  toggleNightLayer: () => set((state) => ({ nightLayer: !state.nightLayer })),

  selectedLocation: { lat: 35.6762, lng: 139.6503, label: "Tokyo, Japan" },
  setSelectedLocation: (location) => set({ selectedLocation: location }),

  focusSignal: 0,
  requestFocus: () => set((state) => ({ focusSignal: state.focusSignal + 1 })),

  selectedEarthquakeId: null,
  setSelectedEarthquakeId: (id) => set({ selectedEarthquakeId: id }),

  searchQuery: "",
  setSearchQuery: (query) => set({ searchQuery: query }),

  safetyZones: [],
  setSafetyZones: (zones) => set({ safetyZones: zones }),
  addSafetyZone: (zone) =>
    set((state) => {
      const zones = [...state.safetyZones, { ...zone, id: crypto.randomUUID() }];
      persistSafetyZones(zones);
      return { safetyZones: zones };
    }),
  removeSafetyZone: (id) =>
    set((state) => {
      const zones = state.safetyZones.filter((z) => z.id !== id);
      persistSafetyZones(zones);
      return { safetyZones: zones };
    }),
}));
