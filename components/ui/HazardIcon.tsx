import type { ReactElement } from "react";
import type { HazardLayerId } from "@/types";

function Earthquake() {
  return <path d="M1.5 11h2.5l1.5-5 2.5 9 2-11 2 7.5h2.5l1.3-3.5 1 3.5h2.7" />;
}

function Tsunami() {
  return (
    <>
      <path d="M1.5 8.5c1.3-1.6 2.7-1.6 4 0s2.7 1.6 4 0 2.7-1.6 4 0 2.7 1.6 4 0" />
      <path d="M1.5 13c1.3-1.6 2.7-1.6 4 0s2.7 1.6 4 0 2.7-1.6 4 0 2.7 1.6 4 0" />
    </>
  );
}

function Cyclone() {
  return (
    <>
      <path d="M17 10a7 7 0 1 0-7 7" />
      <path d="M13 10a3 3 0 1 0-3 3" />
    </>
  );
}

function Wildfire() {
  return <path d="M10 2.5c-2 3-5 5-5 9a5 5 0 0 0 10 0c0-2.3-1.4-3.8-1.4-3.8s-.4 1.9-1.8 1.9c-1 0-1.4-.9-1-2.3.4-1.4.9-2.4-.8-4.8Z" />;
}

function Volcano() {
  return (
    <>
      <path d="M2.5 17.5 8 5l1.8 3.6L11.5 5l6 12.5z" />
      <circle cx="9.7" cy="3" r="0.9" fill="currentColor" stroke="none" />
      <path d="M8.2 1.8 7.5.5M11.2 1.8l.7-1.3" strokeLinecap="round" />
    </>
  );
}

const ICONS: Record<HazardLayerId, () => ReactElement> = {
  earthquakes: Earthquake,
  tsunami: Tsunami,
  cyclones: Cyclone,
  wildfires: Wildfire,
  volcanoes: Volcano,
};

interface HazardIconProps {
  id: HazardLayerId;
  className?: string;
}

export function HazardIcon({ id, className }: HazardIconProps) {
  const Glyph = ICONS[id];
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <Glyph />
    </svg>
  );
}
