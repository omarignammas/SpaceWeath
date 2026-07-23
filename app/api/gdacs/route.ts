import { NextResponse } from "next/server";
import { fetchProxied } from "@/lib/api/fetchProxied";

// GDACS (Global Disaster Alert and Coordination System) sends no CORS
// headers, so this proxy is load-bearing (not just a caching nicety) — the
// browser can't fetch it directly. We only need tsunami alerts here; other
// hazard types are covered by EONET.

interface GdacsRawResponse {
  features?: { properties?: { eventtype?: string } }[];
}

export async function GET() {
  const result = await fetchProxied<GdacsRawResponse>(
    "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH",
    300,
  );

  const features =
    result.ok && Array.isArray(result.data.features)
      ? result.data.features.filter((f) => f.properties?.eventtype === "TS")
      : [];

  return NextResponse.json(
    { type: "FeatureCollection", features },
    { status: result.ok ? 200 : result.status, headers: { "Cache-Control": "public, max-age=300" } },
  );
}
