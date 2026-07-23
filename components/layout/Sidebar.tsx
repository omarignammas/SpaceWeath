import { LayerToggles } from "@/components/controls/LayerToggles";
import { MagnitudeFilter } from "@/components/controls/MagnitudeFilter";
import { TimeWindow } from "@/components/controls/TimeWindow";
import { EarthquakeStats } from "@/components/panels/EarthquakeStats";
import { RecentEarthquakes } from "@/components/panels/RecentEarthquakes";

export function Sidebar() {
  return (
    <nav
      aria-label="Hazard filters"
      className="flex flex-col gap-4 overflow-y-auto p-4 scroll-thin lg:h-full"
    >
      <LayerToggles />
      <MagnitudeFilter />
      <TimeWindow />
      <EarthquakeStats />
      <RecentEarthquakes />
    </nav>
  );
}
