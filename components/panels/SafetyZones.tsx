"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/ui/Panel";
import { useAppStore } from "@/store/useAppStore";
import { useAllHazardPoints } from "@/lib/hazards";
import { haversineDistanceKm } from "@/lib/geo";
import type { SafetyZone } from "@/types";

const RADIUS_OPTIONS_KM = [25, 50, 100, 250, 500];
const STORAGE_KEY = "terra-watch:safety-zones";

function zoneNearbyHazards(zone: SafetyZone, hazards: ReturnType<typeof useAllHazardPoints>) {
  return hazards
    .map((h) => ({ ...h, distanceKm: haversineDistanceKm(zone, h) }))
    .filter((h) => h.distanceKm <= zone.radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function SafetyZones() {
  const safetyZones = useAppStore((s) => s.safetyZones);
  const setSafetyZones = useAppStore((s) => s.setSafetyZones);
  const addSafetyZone = useAppStore((s) => s.addSafetyZone);
  const removeSafetyZone = useAppStore((s) => s.removeSafetyZone);
  const selectedLocation = useAppStore((s) => s.selectedLocation);
  const setSelectedLocation = useAppStore((s) => s.setSelectedLocation);
  const requestFocus = useAppStore((s) => s.requestFocus);
  const hazards = useAllHazardPoints();

  const [name, setName] = useState("");
  const [radiusKm, setRadiusKm] = useState(50);

  // Hydrate from localStorage once on mount — the store itself can't do this
  // (it also runs during SSR, where localStorage doesn't exist).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSafetyZones(JSON.parse(raw));
    } catch {
      // Corrupt or inaccessible storage — just start empty.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount only
  }, []);

  function handleAdd() {
    if (!selectedLocation) return;
    addSafetyZone({
      name: name.trim() || selectedLocation.label || "Unnamed zone",
      lat: selectedLocation.lat,
      lng: selectedLocation.lng,
      radiusKm,
    });
    setName("");
  }

  return (
    <Panel title="Safety Zones">
      <p className="text-xs text-ink-dim">
        Save a location and get flagged when a hazard lands inside its radius.
      </p>

      <div className="mt-3 flex flex-col gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={selectedLocation?.label ?? "Zone name"}
          className="w-full border border-hairline bg-transparent px-2 py-1.5 text-[13px] text-ink placeholder:text-ink-faint outline-none"
        />
        <div className="flex items-center gap-2">
          <label htmlFor="zone-radius" className="sr-only">
            Radius
          </label>
          <select
            id="zone-radius"
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="border border-hairline bg-transparent px-2 py-1.5 text-[13px] text-ink outline-none"
          >
            {RADIUS_OPTIONS_KM.map((km) => (
              <option key={km} value={km} className="bg-panel">
                {km} km radius
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAdd}
            disabled={!selectedLocation}
            className="flex-1 border border-hairline bg-white/[0.03] px-2 py-1.5 text-[13px] text-ink-dim transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            Add at {selectedLocation?.label ?? "selected point"}
          </button>
        </div>
      </div>

      {safetyZones.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-2">
          {safetyZones.map((zone) => {
            const nearby = zoneNearbyHazards(zone, hazards);
            const isAlert = nearby.length > 0;
            return (
              <li key={zone.id} className={`border p-2 ${isAlert ? "border-hazard-red/40 bg-hazard-red/10" : "border-hairline"}`}>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLocation({ lat: zone.lat, lng: zone.lng, label: zone.name });
                      requestFocus();
                    }}
                    className="min-w-0 text-left"
                  >
                    <span className="block truncate text-[13px] font-medium text-ink hover:underline">{zone.name}</span>
                    <span className="text-xs text-ink-dim">{zone.radiusKm} km radius</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSafetyZone(zone.id)}
                    aria-label={`Remove ${zone.name}`}
                    className="shrink-0 text-xs text-ink-faint hover:text-ink"
                  >
                    ✕
                  </button>
                </div>
                <p className={`mt-1 text-xs ${isAlert ? "text-hazard-red" : "text-hazard-green"}`}>
                  {isAlert
                    ? `${nearby.length} hazard${nearby.length > 1 ? "s" : ""} nearby — closest: ${nearby[0].label} (${Math.round(nearby[0].distanceKm)} km)`
                    : "Clear — no active hazards in range"}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-ink-faint">No saved zones yet.</p>
      )}
    </Panel>
  );
}
