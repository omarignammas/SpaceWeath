import { CitySearch } from "@/components/controls/CitySearch";
import { UtcClock } from "@/components/controls/UtcClock";
import { GlobeView } from "@/components/globe/GlobeView";
import { GlobeControls } from "@/components/globe/GlobeControls";

export function CenterPanel() {
  return (
    <div className="flex h-full min-w-0 flex-col border-x border-hairline">
      <div className="flex items-center gap-3 border-b border-hairline px-4 py-3">
        <CitySearch />
        <UtcClock />
      </div>
      <div className="min-h-0 flex-1">
        <GlobeView />
      </div>
      <div className="border-t border-hairline px-4 py-3">
        <GlobeControls />
      </div>
    </div>
  );
}
