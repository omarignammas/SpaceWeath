# SpaceWeath

**Watch the planet in real time.** An interactive 3D globe that brings Earth's most powerful natural events to life — live earthquakes as they strike, shifting weather across every continent, wildfires, volcanoes, cyclone tracks, and tsunami alerts, all in one dashboard.

![SpaceWeath dashboard — night view with live earthquake, wildfire and volcano markers](docs/screenshots/hero-dashboard.png)

## What it does

SpaceWeath is a real-time global hazard and weather monitor built around a WebGL globe. Every marker on it is live data, not a mock:

- **Interactive 3D globe** — Blue Marble day texture, a proper physically-lit night mode where city light clusters actually glow, atmosphere scattering, and smooth orbit/zoom controls.
- **Seamless 2D handoff** — zoom in past a threshold and the globe cross-fades into a real street-level OpenStreetMap view, then hands back cleanly when you zoom out.
- **Live weather** — search any city (or click anywhere on the globe) for current conditions, an hour-by-hour forecast for the rest of the day, and a 7-day outlook, all from Open-Meteo.
- **Live earthquakes** — the USGS feed rendered as magnitude-scaled, severity-colored markers with a pulsing "signal" ring on every quake (bigger quakes pulse wider, faster, brighter), filterable by minimum magnitude and time window, plus a live ticker and a recent-quakes list.
- **Every other hazard type** — active wildfires and volcanoes (NASA EONET), tropical cyclone tracks with a wind-speed color gradient showing intensification along the path (also EONET), and tsunami alerts (GDACS) — each an independently toggleable layer.
- **Personal safety zones** — save a location and a radius; it's drawn on the globe as a live circle that turns red the moment any active hazard, of any kind, lands inside it.
- **Tsunami travel-time rings** — select a major (M7+) earthquake or an active tsunami alert and the globe draws concentric 1h/2h/4h/8h isochrones from the epicenter, so you can see at a glance how much warning time a distant coastline has.
- **Fully responsive** — same feature set on desktop and mobile, with a layout that actually reflows instead of just shrinking.

## Screenshots

| Selecting an earthquake | Mobile |
| --- | --- |
| ![Earthquake selected: shockwave rings, event detail, and the weather panel following the selected location](docs/screenshots/earthquake-detail.png) | ![Mobile layout with a taller globe view and full hazard-layer list](docs/screenshots/mobile-view.png) |

## Tech stack

- **[Next.js 15](https://nextjs.org/)** (App Router) + **React 19** + **TypeScript**
- **[react-globe.gl](https://github.com/vasturiano/react-globe.gl)** / **three.js** for the WebGL globe
- **[MapLibre GL JS](https://maplibre.org/)** for the 2D street-level handoff
- **[Zustand](https://github.com/pmndrs/zustand)** for app state, **[TanStack Query](https://tanstack.com/query)** for data fetching/caching
- **Tailwind CSS v4** for styling
- Next.js **API routes** as server-side proxies for upstream APIs that don't send CORS headers (or to keep a shared cache in front of ones that do)

### Data sources

| Source | Used for |
| --- | --- |
| [USGS Earthquake Hazards Program](https://earthquake.usgs.gov/) | Live earthquake feed |
| [Open-Meteo](https://open-meteo.com/) | Geocoding, current conditions, hourly & 7-day forecasts |
| [NASA EONET](https://eonet.gsfc.nasa.gov/) | Wildfires, volcanoes, tropical cyclone tracks |
| [GDACS](https://www.gdacs.org/) | Tsunami alerts |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Street-level map tiles |

No API keys required — every source above is free and publicly accessible.

## Getting started

```bash
git clone https://github.com/omarignammas/SpaceWeath.git
cd SpaceWeath
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). That's it — no environment variables or API keys to configure.

```bash
npm run build   # production build
npm run start   # serve the production build
npm run lint    # eslint
```

## How it's put together

- `app/` — Next.js App Router pages and the `/api/eonet` and `/api/gdacs` proxy routes
- `components/globe/` — the globe itself, the 2D map cross-fade, and the layer-rendering logic
- `components/panels/` · `components/controls/` — the dashboard's data panels and filter controls
- `lib/api/` — typed fetchers and React Query hooks per data source
- `store/` — the single Zustand store driving filters, selection, and layer visibility

## Notes on the tsunami rings

The travel-time isochrones use a constant deep-ocean wave speed (~700 km/h) to draw simple circular rings — a quick, honest approximation for "how much time does that coastline roughly have," not a bathymetry-accurate physics model. Real tsunami propagation follows ocean depth and coastline shape, not a circle.
