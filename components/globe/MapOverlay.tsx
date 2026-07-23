"use client";

import { useEffect, useRef } from "react";
import type { Map as MaplibreMap, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const OSM_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      // OSM's tile server only serves up to z19; without this MapLibre keeps
      // requesting (and CORS-failing on) nonexistent z20+ tiles past that.
      maxzoom: 19,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

const CENTER_EPSILON = 0.01;
const EXIT_ZOOM_THRESHOLD = 3;

interface MapOverlayProps {
  center: { lat: number; lng: number } | null;
  opacity: number;
  interactive: boolean;
  onZoomOutRequest: () => void;
  onCenterChange: (center: { lat: number; lng: number }) => void;
}

export function MapOverlay({ center, opacity, interactive, onZoomOutRequest, onCenterChange }: MapOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MaplibreMap | null>(null);
  const lastCenterRef = useRef<{ lat: number; lng: number } | null>(null);
  const onZoomOutRequestRef = useRef(onZoomOutRequest);
  const onCenterChangeRef = useRef(onCenterChange);
  useEffect(() => {
    onZoomOutRequestRef.current = onZoomOutRequest;
    onCenterChangeRef.current = onCenterChange;
  });

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;

    import("maplibre-gl").then(({ Map: MaplibreMapCtor }) => {
      if (cancelled || !containerRef.current) return;
      const map = new MaplibreMapCtor({
        container: containerRef.current,
        style: OSM_STYLE,
        center: center ? [center.lng, center.lat] : [0, 0],
        zoom: 9,
        maxZoom: 19,
        attributionControl: { compact: true },
      });
      map.on("zoomend", () => {
        if (map.getZoom() < EXIT_ZOOM_THRESHOLD) onZoomOutRequestRef.current();
      });
      map.on("moveend", () => {
        const { lat, lng } = map.getCenter();
        onCenterChangeRef.current({ lat, lng });
      });
      mapRef.current = map;
    });

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init once; center handled by the effect below
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !center) return;
    const last = lastCenterRef.current;
    // Only jump on a genuinely new focus target (e.g. a search/ticker fly-to)
    // — not on our own pan/zoom, which never touches this prop.
    if (!last || Math.abs(last.lat - center.lat) > CENTER_EPSILON || Math.abs(last.lng - center.lng) > CENTER_EPSILON) {
      map.jumpTo({ center: [center.lng, center.lat] });
      lastCenterRef.current = center;
    }
  }, [center]);

  return (
    <div
      className="absolute inset-0"
      style={{ opacity, pointerEvents: interactive ? "auto" : "none", transition: "opacity 400ms ease" }}
      aria-hidden={opacity < 0.05}
    >
      {/* MapLibre stamps its own `position: relative` onto whatever element
          we hand it as `container` — using a separate inner div (instead of
          putting `ref` on the `absolute inset-0` div above) keeps that from
          clobbering our positioning. */}
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
