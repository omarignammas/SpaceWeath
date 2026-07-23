import type { ReactElement } from "react";
import type { WmoIconId } from "@/lib/wmo";

const CLOUD_PATH = "M5.5 15.5h9a3 3 0 0 0 .5-5.96 4.5 4.5 0 0 0-8.62-1.79A3.5 3.5 0 0 0 5.5 15.5Z";

function Sun() {
  return (
    <>
      <circle cx="10" cy="9.5" r="3.25" />
      <path d="M10 3v1.5M10 14.5V16M4.4 4.4l1.05 1.05M14.55 14.55l1.05 1.05M3 9.5h1.5M15.5 9.5H17M4.4 14.6l1.05-1.05M14.55 4.45l1.05-1.05" />
    </>
  );
}

function Cloud() {
  return <path d={CLOUD_PATH} />;
}

function PartlyCloudy() {
  return (
    <>
      <path d="M6.5 6.5v-2M4 8.9 2.7 7.8M15.3 7.8 14 8.9" />
      <circle cx="6.5" cy="9" r="2.25" />
      <path d="M8.5 16h6.2a2.7 2.7 0 0 0 .4-5.37 4 4 0 0 0-7.36-1.4" />
    </>
  );
}

function Fog() {
  return (
    <>
      <path d={CLOUD_PATH} transform="translate(0,-1.5)" />
      <path d="M3.5 16.5h13M5 18.5h10" />
    </>
  );
}

function Drizzle() {
  return (
    <>
      <path d={CLOUD_PATH} />
      <path d="M7.5 17v1.2M10 17v1.2M12.5 17v1.2" />
    </>
  );
}

function Rain() {
  return (
    <>
      <path d={CLOUD_PATH} />
      <path d="M7 17.3 6.3 19M10 17.3l-.7 1.7M13 17.3l-.7 1.7" />
    </>
  );
}

function Snow() {
  return (
    <>
      <path d={CLOUD_PATH} />
      <path d="M7.3 17v2.4M6.1 17.6l2.4 1.2M8.5 17.6l-2.4 1.2M12.7 17v2.4M11.5 17.6l2.4 1.2M13.9 17.6l-2.4 1.2" />
    </>
  );
}

function Storm() {
  return (
    <>
      <path d={CLOUD_PATH} />
      <path d="M10.3 16.5 8.6 19.6h2.3L9.4 22.5" strokeLinejoin="round" />
    </>
  );
}

const ICONS: Record<WmoIconId, () => ReactElement> = {
  clear: Sun,
  "partly-cloudy": PartlyCloudy,
  cloudy: Cloud,
  fog: Fog,
  drizzle: Drizzle,
  rain: Rain,
  snow: Snow,
  storm: Storm,
};

interface WeatherIconProps {
  id: WmoIconId;
  className?: string;
}

export function WeatherIcon({ id, className }: WeatherIconProps) {
  const Glyph = ICONS[id];
  return (
    <svg
      viewBox="0 0 20 22"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden
    >
      <Glyph />
    </svg>
  );
}
