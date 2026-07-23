const SOURCES = [
  { label: "USGS", href: "https://earthquake.usgs.gov/" },
  { label: "Open-Meteo", href: "https://open-meteo.com/" },
  { label: "NASA EONET", href: "https://eonet.gsfc.nasa.gov/" },
  { label: "GDACS", href: "https://www.gdacs.org/" },
  { label: "OpenStreetMap", href: "https://www.openstreetmap.org/copyright" },
];

export function AttributionFooter() {
  return (
    <footer className="shrink-0 border-t border-hairline bg-base px-4 py-1.5 text-center text-[11px] text-ink-faint">
      Data:{" "}
      {SOURCES.map((source, i) => (
        <span key={source.label}>
          <a href={source.href} target="_blank" rel="noreferrer" className="hover:text-ink-dim hover:underline">
            {source.label}
          </a>
          {i < SOURCES.length - 1 ? " · " : ""}
        </span>
      ))}
    </footer>
  );
}
