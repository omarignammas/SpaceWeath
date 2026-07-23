const EARTH_RADIUS_KM = 6371;

export interface LatLng {
  lat: number;
  lng: number;
}

export function haversineDistanceKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/**
 * A small-circle approximation around `center` at `radiusKm`, as a closed
 * ring of [lng, lat] pairs (GeoJSON coordinate order). Good enough for the
 * zone/isochrone radii this app deals with (tens to a couple thousand km);
 * distorts increasingly near the poles, which we accept for this use case.
 */
export function circleRingCoordinates(center: LatLng, radiusKm: number, points = 72): [number, number][] {
  const coords: [number, number][] = [];
  const latRad = (center.lat * Math.PI) / 180;
  const cosLat = Math.cos(latRad) || 1e-6;
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * 2 * Math.PI;
    const dLat = (radiusKm / EARTH_RADIUS_KM) * Math.cos(angle);
    const dLng = ((radiusKm / EARTH_RADIUS_KM) * Math.sin(angle)) / cosLat;
    coords.push([center.lng + (dLng * 180) / Math.PI, center.lat + (dLat * 180) / Math.PI]);
  }
  return coords;
}

/** The point `radiusKm` due north of `center` — used to anchor a ring's label. */
export function pointNorthOf(center: LatLng, radiusKm: number): LatLng {
  return { lat: center.lat + (radiusKm / EARTH_RADIUS_KM) * (180 / Math.PI), lng: center.lng };
}
