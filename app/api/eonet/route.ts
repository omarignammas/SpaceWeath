import { NextResponse, type NextRequest } from "next/server";
import { fetchProxied } from "@/lib/api/fetchProxied";

// NASA EONET (Earth Observatory Natural Event Tracker) — CORS-enabled, but
// proxied anyway for a consistent server-side cache across all hazard sources.
const VALID_CATEGORIES = new Set(["wildfires", "volcanoes", "severeStorms"]);

export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category");
  if (!category || !VALID_CATEGORIES.has(category)) {
    return NextResponse.json({ error: "Invalid or missing category" }, { status: 400 });
  }

  const url = new URL("https://eonet.gsfc.nasa.gov/api/v3/events");
  url.searchParams.set("status", "open");
  url.searchParams.set("category", category);
  url.searchParams.set("limit", "75");

  const result = await fetchProxied(url, 300);
  if (!result.ok) {
    return NextResponse.json({ error: "EONET request failed" }, { status: result.status });
  }

  return NextResponse.json(result.data, { headers: { "Cache-Control": "public, max-age=300" } });
}
