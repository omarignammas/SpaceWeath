import { LocationWeather } from "@/components/panels/LocationWeather";
import { HourlyForecast } from "@/components/panels/HourlyForecast";
import { ForecastChart } from "@/components/panels/ForecastChart";
import { EventDetail } from "@/components/panels/EventDetail";
import { SafetyZones } from "@/components/panels/SafetyZones";

export function RightRail() {
  return (
    <aside
      aria-label="Selected location and event"
      className="flex flex-col gap-4 overflow-y-auto p-4 scroll-thin lg:h-full"
    >
      <LocationWeather />
      <HourlyForecast />
      <ForecastChart />
      <EventDetail />
      <SafetyZones />
    </aside>
  );
}
