"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { GlobeMethods } from "react-globe.gl";
import {
  AmbientLight,
  CanvasTexture,
  Color,
  DirectionalLight,
  MeshPhongMaterial,
  SRGBColorSpace,
  type Texture,
} from "three";
import { useAppStore } from "@/store/useAppStore";
import {
  useEarthquakes,
  getEarthquakeSeverity,
  magnitudeToPointRadius,
  magnitudeToRingConfig,
  type RingConfig,
} from "@/lib/api/earthquakes";
import {
  useEonetEvents,
  latestTrackPoint,
  windSpeedToSeverity,
  windSpeedToPointRadius,
} from "@/lib/api/eonet";
import { useTsunamiAlerts, gdacsAlertToSeverity } from "@/lib/api/gdacs";
import { HAZARD_HEX, WILDFIRE_HEX, VOLCANO_HEX } from "@/lib/constants";
import { escapeHtml } from "@/lib/escapeHtml";
import { haversineDistanceKm, circleRingCoordinates, pointNorthOf, type LatLng } from "@/lib/geo";
import { MapOverlay } from "./MapOverlay";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });

const INITIAL_POV = { lat: 20, lng: 0, altitude: 1.6 };
const FOCUS_ALTITUDE = 0.4;
const HAZARD_AMBER = "#e8a33d";
const LOCATION_POINT_RADIUS = 0.35;
const LOCATION_RING_CONFIG: RingConfig = { maxRadius: 4, propagationSpeed: 2, repeatPeriod: 1200, peakAlpha: 1 };
const NIGHT_TEXTURE_URL = "/globe/earth-night.jpg";

// Below this altitude the 2D street map starts fading in; by the lower bound
// it's fully opaque and takes over interaction. Above FOCUS_ALTITUDE (the
// "zoom to region" / search fly-to target), so normal navigation never
// accidentally triggers the handoff.
const MAP_HANDOFF_HIGH_ALT = 0.22;
const MAP_HANDOFF_LOW_ALT = 0.1;
const MAP_EXIT_ALTITUDE = 0.3;

type GlobePoint =
  | { kind: "location"; lat: number; lng: number }
  | { kind: "earthquake"; id: string; lat: number; lng: number; mag: number; place: string }
  | { kind: "wildfire"; id: string; lat: number; lng: number; title: string }
  | { kind: "volcano"; id: string; lat: number; lng: number; title: string }
  | { kind: "tsunami"; id: string; lat: number; lng: number; title: string; alertLevel: "Green" | "Orange" | "Red" }
  | { kind: "cyclone"; id: string; lat: number; lng: number; title: string; windKts: number | null };

interface CyclonePath {
  id: string;
  title: string;
  maxWindKts: number | null;
  points: { lat: number; lng: number }[];
  colors: string[];
}

type PolygonGeometry = { type: "Polygon"; coordinates: [number, number][][] };

type GlobePolygon =
  | { kind: "zone"; id: string; name: string; radiusKm: number; hasAlert: boolean; geometry: PolygonGeometry }
  | { kind: "tsunami-ring"; id: string; hours: number; geometry: PolygonGeometry };

const SKY_HEX = "#7fb0e0";
// Rough deep-ocean tsunami propagation speed — a constant-speed circular
// approximation, not real bathymetry-based wave modeling. Good for a rough
// "how much time do coastlines this far away have" sense, not navigation.
const TSUNAMI_SPEED_KMH = 700;
const TSUNAMI_RING_HOURS = [1, 2, 4, 8];
const TSUNAMI_TRIGGER_MAG = 7;

function tsunamiRingColor(hours: number): string {
  if (hours <= 1) return HAZARD_HEX.red;
  if (hours <= 2) return HAZARD_HEX.orange;
  if (hours <= 4) return HAZARD_HEX.amber;
  return SKY_HEX;
}

function polygonCapColorFor(p: GlobePolygon): string {
  if (p.kind === "tsunami-ring") return "rgba(0, 0, 0, 0)";
  return p.hasAlert ? "rgba(214, 59, 51, 0.16)" : "rgba(127, 176, 224, 0.08)";
}

function polygonStrokeColorFor(p: GlobePolygon): string {
  if (p.kind === "tsunami-ring") return tsunamiRingColor(p.hours);
  return p.hasAlert ? HAZARD_HEX.red : SKY_HEX;
}

function polygonLabelFor(p: GlobePolygon): string {
  if (p.kind === "tsunami-ring") {
    return `<div style="${TOOLTIP_STYLE}">Tsunami wave front · ~${p.hours}h (est.)</div>`;
  }
  return `<div style="${TOOLTIP_STYLE}"><b>${escapeHtml(p.name)}</b> · ${p.radiusKm} km${p.hasAlert ? " · hazard in range" : ""}</div>`;
}

const TOOLTIP_STYLE = "font:12px 'JetBrains Mono', monospace; padding:2px 4px;";

function pointColorFor(p: GlobePoint): string {
  switch (p.kind) {
    case "location":
      return HAZARD_AMBER;
    case "earthquake":
      return HAZARD_HEX[getEarthquakeSeverity(p.mag)];
    case "wildfire":
      return WILDFIRE_HEX;
    case "volcano":
      return VOLCANO_HEX;
    case "tsunami":
      return HAZARD_HEX[gdacsAlertToSeverity(p.alertLevel)];
    case "cyclone":
      return HAZARD_HEX[windSpeedToSeverity(p.windKts)];
  }
}

function pointRadiusFor(p: GlobePoint): number {
  switch (p.kind) {
    case "location":
      return LOCATION_POINT_RADIUS;
    case "earthquake":
      return magnitudeToPointRadius(p.mag);
    case "wildfire":
      return 0.28;
    case "volcano":
      return 0.3;
    case "tsunami":
      return p.alertLevel === "Red" ? 0.42 : p.alertLevel === "Orange" ? 0.34 : 0.28;
    case "cyclone":
      return windSpeedToPointRadius(p.windKts);
  }
}

function pointLabelFor(p: GlobePoint): string {
  switch (p.kind) {
    case "location":
      return "";
    case "earthquake":
      return `<div style="${TOOLTIP_STYLE}"><b>M ${p.mag.toFixed(1)}</b> ${escapeHtml(p.place)}</div>`;
    case "wildfire":
      return `<div style="${TOOLTIP_STYLE}"><b>Wildfire</b> ${escapeHtml(p.title)}</div>`;
    case "volcano":
      return `<div style="${TOOLTIP_STYLE}"><b>Volcano</b> ${escapeHtml(p.title)}</div>`;
    case "tsunami":
      return `<div style="${TOOLTIP_STYLE}"><b>${p.alertLevel} tsunami alert</b> ${escapeHtml(p.title)}</div>`;
    case "cyclone":
      return `<div style="${TOOLTIP_STYLE}"><b>${escapeHtml(p.title)}</b>${p.windKts ? ` · ${p.windKts} kt` : ""}</div>`;
  }
}

// Rings only ever render for these two kinds (see `rings` below) — narrowing
// the type here (rather than accepting the full GlobePoint union) is what
// lets TypeScript confirm `.mag` is actually available in the non-location case.
type RingPoint = Extract<GlobePoint, { kind: "location" } | { kind: "earthquake" }>;

function ringConfigFor(p: RingPoint): RingConfig {
  return p.kind === "location" ? LOCATION_RING_CONFIG : magnitudeToRingConfig(p.mag);
}

function hexToRgbaFader(hex: string, peakAlpha: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (t: number) => `rgba(${r}, ${g}, ${b}, ${peakAlpha * (1 - t)})`;
}

function useContainerSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}

export function GlobeView() {
  const [containerRef, { width, height }] = useContainerSize();
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [nightTexture, setNightTexture] = useState<Texture | null>(null);
  const [altitude, setAltitude] = useState(INITIAL_POV.altitude);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number } | null>(null);
  const mapExploredCenterRef = useRef<{ lat: number; lng: number } | null>(null);

  const theme = useAppStore((s) => s.theme);
  const autoRotate = useAppStore((s) => s.autoRotate);
  const nightLayer = useAppStore((s) => s.nightLayer);
  const selectedLocation = useAppStore((s) => s.selectedLocation);
  const setSelectedLocation = useAppStore((s) => s.setSelectedLocation);
  const setSelectedEarthquakeId = useAppStore((s) => s.setSelectedEarthquakeId);
  const selectedEarthquakeId = useAppStore((s) => s.selectedEarthquakeId);
  const focusSignal = useAppStore((s) => s.focusSignal);
  const activeLayers = useAppStore((s) => s.activeLayers);
  const timeWindow = useAppStore((s) => s.timeWindow);
  const minMagnitude = useAppStore((s) => s.minMagnitude);
  const safetyZones = useAppStore((s) => s.safetyZones);

  const { events } = useEarthquakes(timeWindow, minMagnitude);
  const { data: wildfires = [] } = useEonetEvents("wildfires");
  const { data: volcanoes = [] } = useEonetEvents("volcanoes");
  const { data: cyclones = [] } = useEonetEvents("severeStorms");
  const { data: tsunamiAlerts = [] } = useTsunamiAlerts();

  // One persistent material, mutated in place rather than swapped: three-globe
  // only re-loads globeImageUrl/bumpImageUrl onto *whichever* material object
  // is current when those URL props change, so a stable reference here is
  // what lets the emissive night-glow toggle below stay wired to the same
  // maps the day/night texture swap already sets up. A ref (not useMemo) is
  // what makes this stable-yet-mutable object legitimate to hold and edit.
  // React's own docs endorse this lazy-ref-init pattern (create-once, mutate
  // freely after) for exactly this kind of stable-but-imperative object; the
  // stricter compiler lint doesn't have an exception for it, hence the disables.
  const globeMaterialRef = useRef<MeshPhongMaterial | null>(null);
  // eslint-disable-next-line react-hooks/refs -- lazy ref init, see comment above
  if (!globeMaterialRef.current) {
    globeMaterialRef.current = new MeshPhongMaterial({ bumpScale: 8 });
  }
  // eslint-disable-next-line react-hooks/refs
  const globeMaterial = globeMaterialRef.current;

  // City lights should glow on their own, not look like sunlit terrain — load
  // the night texture once and drive it as an emissive map instead. Loaded
  // via an offscreen canvas (not TextureLoader) so a contrast mask can be
  // applied first. Measured this texture directly: real cities (Tokyo,
  // Cairo, London...) sit around luminance 90-115, while both open ocean
  // AND unlit land (Sahara, Antarctica) sit around 12-80 with a consistent
  // blue-heavy tint (the texture's "moonlight" styling for anything dark).
  // A per-channel threshold let that blue tint survive in unlit land once
  // boosted, washing continents cyan; masking on combined luminance instead
  // — and leaving surviving pixels' hue untouched — crushes both classes of
  // background to true black while keeping real lights' actual color.
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const LUMINANCE_THRESHOLD = 70; // 0-255; between the unlit-land (~50-80) and real-city (~90+) clusters
      for (let i = 0; i < data.length; i += 4) {
        const luminance = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (luminance < LUMINANCE_THRESHOLD) {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
        }
      }
      ctx.putImageData(imageData, 0, 0);
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      setNightTexture(texture);
    };
    img.src = NIGHT_TEXTURE_URL;
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (nightLayer && nightTexture) {
      // A warm amber tint — real city lights skew warm/sodium-vapor, not white.
      globeMaterial.emissive = new Color(0xffb84d);
      globeMaterial.emissiveMap = nightTexture;
      globeMaterial.emissiveIntensity = 1.6;
    } else {
      globeMaterial.emissiveIntensity = 0;
    }
    globeMaterial.needsUpdate = true;
  }, [nightLayer, nightTexture, globeMaterial]);

  // Keep the OrbitControls' auto-rotate flag in sync with the store toggle —
  // but force it off once we're zooming into the 2D map handoff band. Left
  // spinning, auto-rotate kept nudging the centered longitude throughout the
  // multi-second zoom-in transition, so by the time the map captured that
  // center it had drifted well away from the city the user actually searched.
  useEffect(() => {
    const controls = globeRef.current?.controls();
    if (!controls) return;
    controls.autoRotate = autoRotate && altitude > MAP_HANDOFF_HIGH_ALT;
  }, [autoRotate, altitude]);

  // "Zoom to region" bumps focusSignal — fly to the selected point when it does.
  const skipNextFocus = useRef(true);
  useEffect(() => {
    if (skipNextFocus.current) {
      skipNextFocus.current = false;
      return;
    }
    if (!selectedLocation || !globeRef.current) return;
    globeRef.current.pointOfView(
      { lat: selectedLocation.lat, lng: selectedLocation.lng, altitude: FOCUS_ALTITUDE },
      1000,
    );
    // Only the signal should retrigger this — selectedLocation is read, not watched.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSignal]);

  const mapOpacity = Math.min(
    1,
    Math.max(0, (MAP_HANDOFF_HIGH_ALT - altitude) / (MAP_HANDOFF_HIGH_ALT - MAP_HANDOFF_LOW_ALT)),
  );
  const mapInteractive = mapOpacity >= 0.95;

  // Two live WebGL contexts rendering every frame (three.js for the globe,
  // MapLibre for the map) contend for the same GPU/driver resources — in
  // testing this starved MapLibre's raster tiles of paint time, leaving them
  // blank/transparent with the globe showing through. Pausing the now-hidden
  // globe once the map fully takes over gives the map sole use of the GPU.
  useEffect(() => {
    if (mapInteractive) {
      globeRef.current?.pauseAnimation();
    } else {
      globeRef.current?.resumeAnimation();
    }
  }, [mapInteractive]);

  function handleMapZoomOutRequest() {
    // An *animated* pointOfView from a paused-then-just-resumed globe doesn't
    // reliably progress (verified: it stalls at the pre-pause position), and
    // resuming the render loop first fires a stale `change` event carrying
    // the old altitude, racing our reset below. Snapping instantly (0ms)
    // sidesteps both: the camera is already at the target before the loop's
    // next tick, so that tick's `change` event reports the correct altitude.
    const target = mapExploredCenterRef.current ?? mapCenter;
    if (target) {
      globeRef.current?.pointOfView({ lat: target.lat, lng: target.lng, altitude: MAP_EXIT_ALTITUDE }, 0);
    }
    globeRef.current?.resumeAnimation();
    setAltitude(MAP_EXIT_ALTITUDE);
  }

  const locationPoints: GlobePoint[] = selectedLocation
    ? [{ kind: "location", lat: selectedLocation.lat, lng: selectedLocation.lng }]
    : [];
  const earthquakePoints: GlobePoint[] = activeLayers.has("earthquakes")
    ? events.map((e) => ({ kind: "earthquake", id: e.id, lat: e.lat, lng: e.lng, mag: e.mag, place: e.place }))
    : [];
  const wildfirePoints: GlobePoint[] = activeLayers.has("wildfires")
    ? wildfires.map((e) => {
        const latest = latestTrackPoint(e);
        return { kind: "wildfire", id: e.id, lat: latest.lat, lng: latest.lng, title: e.title };
      })
    : [];
  const volcanoPoints: GlobePoint[] = activeLayers.has("volcanoes")
    ? volcanoes.map((e) => {
        const latest = latestTrackPoint(e);
        return { kind: "volcano", id: e.id, lat: latest.lat, lng: latest.lng, title: e.title };
      })
    : [];
  const tsunamiPoints: GlobePoint[] = activeLayers.has("tsunami")
    ? tsunamiAlerts.map((a) => ({
        kind: "tsunami",
        id: a.id,
        lat: a.lat,
        lng: a.lng,
        title: a.name,
        alertLevel: a.alertLevel,
      }))
    : [];
  const cyclonePoints: GlobePoint[] = activeLayers.has("cyclones")
    ? cyclones.map((e) => {
        const latest = latestTrackPoint(e);
        return { kind: "cyclone", id: e.id, lat: latest.lat, lng: latest.lng, title: e.title, windKts: latest.magnitudeValue };
      })
    : [];
  const points: GlobePoint[] = [
    ...earthquakePoints,
    ...wildfirePoints,
    ...volcanoPoints,
    ...tsunamiPoints,
    ...cyclonePoints,
    ...locationPoints,
  ];

  // Every quake gets a pulsing "signal" ring, scaled by magnitude — bigger
  // quakes pulse wider, faster and brighter, like a stronger radar ping.
  // (Reserved for earthquakes + the focus marker — the other hazard layers
  // stay static so the globe doesn't turn into a wall of pulsing rings.)
  const rings: GlobePoint[] = [...earthquakePoints, ...locationPoints];

  // Cyclone tracks: a line per storm, colored stop-by-stop by each track
  // point's own wind speed so the path visibly shows intensification.
  const cyclonePaths: CyclonePath[] = activeLayers.has("cyclones")
    ? cyclones
        .filter((e) => e.track.length > 1)
        .map((e) => ({
          id: e.id,
          title: e.title,
          maxWindKts: e.track.reduce<number | null>(
            (max, t) => (t.magnitudeValue !== null && (max === null || t.magnitudeValue > max) ? t.magnitudeValue : max),
            null,
          ),
          points: e.track.map((t) => ({ lat: t.lat, lng: t.lng })),
          colors: e.track.map((t) => HAZARD_HEX[windSpeedToSeverity(t.magnitudeValue)]),
        }))
    : [];

  // Safety zones: a static ring per saved location, colored by whether any
  // currently active hazard (of any kind) falls inside its radius.
  const allHazardLatLngs: LatLng[] = [
    ...earthquakePoints,
    ...wildfirePoints,
    ...volcanoPoints,
    ...tsunamiPoints,
    ...cyclonePoints,
  ];
  const zonePolygons: GlobePolygon[] = safetyZones.map((zone) => ({
    kind: "zone",
    id: zone.id,
    name: zone.name,
    radiusKm: zone.radiusKm,
    hasAlert: allHazardLatLngs.some((h) => haversineDistanceKm(zone, h) <= zone.radiusKm),
    geometry: { type: "Polygon", coordinates: [circleRingCoordinates(zone, zone.radiusKm)] },
  }));

  // Tsunami travel-time rings: constant-speed isochrones from any currently
  // selected major (M7+) quake and any active GDACS tsunami alert. This is a
  // rough circular approximation (see TSUNAMI_SPEED_KMH), not bathymetry-
  // accurate wave modeling — good for "how much time do far coasts have."
  const selectedEq = events.find((e) => e.id === selectedEarthquakeId);
  const tsunamiOrigins: LatLng[] = [
    ...(selectedEq && selectedEq.mag >= TSUNAMI_TRIGGER_MAG ? [{ lat: selectedEq.lat, lng: selectedEq.lng }] : []),
    ...tsunamiAlerts.map((a) => ({ lat: a.lat, lng: a.lng })),
  ];
  const tsunamiRingPolygons: GlobePolygon[] = tsunamiOrigins.flatMap((origin, oi) =>
    TSUNAMI_RING_HOURS.map((hours) => ({
      kind: "tsunami-ring" as const,
      id: `tsu-${oi}-${hours}`,
      hours,
      geometry: { type: "Polygon" as const, coordinates: [circleRingCoordinates(origin, TSUNAMI_SPEED_KMH * hours)] },
    })),
  );
  const allPolygons: GlobePolygon[] = [...zonePolygons, ...tsunamiRingPolygons];

  interface TsunamiLabel {
    id: string;
    text: string;
    lat: number;
    lng: number;
    color: string;
  }
  const tsunamiLabels: TsunamiLabel[] = tsunamiOrigins.flatMap((origin, oi) =>
    TSUNAMI_RING_HOURS.map((hours) => {
      const pt = pointNorthOf(origin, TSUNAMI_SPEED_KMH * hours);
      return { id: `tsu-label-${oi}-${hours}`, text: `${hours}h`, lat: pt.lat, lng: pt.lng, color: tsunamiRingColor(hours) };
    }),
  );

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      {width > 0 && height > 0 ? (
        <Globe
          ref={globeRef}
          width={width}
          height={height}
          backgroundColor={theme === "light" ? "#faf9f7" : "rgba(0,0,0,0)"}
          backgroundImageUrl={theme === "light" ? null : "/globe/night-sky.png"}
          globeImageUrl={nightLayer ? "/globe/earth-night.jpg" : "/globe/earth-blue-marble.jpg"}
          bumpImageUrl="/globe/earth-topology.png"
          globeMaterial={globeMaterial}
          showAtmosphere
          atmosphereColor="#4d7fb3"
          atmosphereAltitude={0.18}
          pointsData={points}
          pointLat="lat"
          pointLng="lng"
          pointColor={(d) => pointColorFor(d as GlobePoint)}
          pointAltitude={0.01}
          pointRadius={(d) => pointRadiusFor(d as GlobePoint)}
          pointLabel={(d) => pointLabelFor(d as GlobePoint)}
          onPointClick={(point) => {
            const p = point as GlobePoint;
            if (p.kind === "earthquake") {
              setSelectedEarthquakeId(p.id);
              setSelectedLocation({ lat: p.lat, lng: p.lng, label: p.place });
            } else if (p.kind !== "location") {
              setSelectedLocation({ lat: p.lat, lng: p.lng, label: p.title });
            }
          }}
          ringsData={rings}
          ringLat="lat"
          ringLng="lng"
          ringColor={(d: object) => {
            const p = d as RingPoint;
            const hex = p.kind === "location" ? HAZARD_AMBER : HAZARD_HEX[getEarthquakeSeverity(p.mag)];
            return hexToRgbaFader(hex, ringConfigFor(p).peakAlpha);
          }}
          ringMaxRadius={(d: object) => ringConfigFor(d as RingPoint).maxRadius}
          ringPropagationSpeed={(d: object) => ringConfigFor(d as RingPoint).propagationSpeed}
          ringRepeatPeriod={(d: object) => ringConfigFor(d as RingPoint).repeatPeriod}
          pathsData={cyclonePaths}
          pathPoints="points"
          pathPointLat="lat"
          pathPointLng="lng"
          pathPointAlt={0.015}
          pathColor={(d: object) => (d as CyclonePath).colors}
          pathStroke={1.2}
          pathLabel={(d) => {
            const path = d as CyclonePath;
            return `<div style="${TOOLTIP_STYLE}"><b>${escapeHtml(path.title)}</b>${path.maxWindKts ? ` · peak ${path.maxWindKts} kt` : ""}</div>`;
          }}
          polygonsData={allPolygons}
          // react-globe.gl's own GeoJsonGeometry type declares `coordinates:
          // number[]`, which doesn't fit real (nested) GeoJSON Polygon rings —
          // the cast keeps our correctly-nested runtime data while satisfying
          // that overly-flat type.
          polygonGeoJsonGeometry={(d: object) => (d as GlobePolygon).geometry as unknown as { type: string; coordinates: number[] }}
          polygonCapColor={(d: object) => polygonCapColorFor(d as GlobePolygon)}
          polygonSideColor={() => "rgba(0, 0, 0, 0)"}
          polygonStrokeColor={(d: object) => polygonStrokeColorFor(d as GlobePolygon)}
          polygonAltitude={0.006}
          polygonLabel={(d) => polygonLabelFor(d as GlobePolygon)}
          labelsData={tsunamiLabels}
          labelLat="lat"
          labelLng="lng"
          labelText="text"
          labelColor={(d: object) => (d as TsunamiLabel).color}
          labelSize={1.1}
          labelDotRadius={0}
          labelIncludeDot={false}
          labelAltitude={0.007}
          onGlobeClick={({ lat, lng }) => setSelectedLocation({ lat, lng })}
          onGlobeReady={() => {
            globeRef.current?.pointOfView(INITIAL_POV, 0);
            const controls = globeRef.current?.controls();
            if (controls) {
              controls.autoRotate = autoRotate;
              controls.autoRotateSpeed = 0.4;
              controls.enableDamping = true;
              // Track altitude continuously so the 2D map can cross-fade in
              // smoothly as the user zooms, rather than snapping at a hard cutoff.
              controls.addEventListener("change", () => {
                const pov = globeRef.current?.pointOfView();
                if (!pov) return;
                setAltitude(pov.altitude);
                if (pov.altitude <= MAP_HANDOFF_HIGH_ALT) {
                  setMapCenter({ lat: pov.lat, lng: pov.lng });
                }
              });
            }
            // Slightly less flat ambient fill, slightly stronger key light —
            // gives the bump-mapped terrain more visible relief when zoomed in.
            globeRef.current?.lights([
              new AmbientLight(0xcccccc, Math.PI * 0.65),
              new DirectionalLight(0xffffff, Math.PI * 1.0),
            ]);
          }}
        />
      ) : null}
      <MapOverlay
        center={mapCenter}
        opacity={mapOpacity}
        interactive={mapInteractive}
        onZoomOutRequest={handleMapZoomOutRequest}
        onCenterChange={(c) => {
          mapExploredCenterRef.current = c;
        }}
      />
      {mapOpacity > 0.5 ? (
        <button
          type="button"
          onClick={handleMapZoomOutRequest}
          className="absolute left-3 top-3 z-10 border border-hairline bg-panel/90 px-3 py-1.5 text-[13px] text-ink-dim backdrop-blur transition-colors hover:text-ink"
        >
          ← Back to globe
        </button>
      ) : null}
    </div>
  );
}
