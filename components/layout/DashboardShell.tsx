import { Sidebar } from "@/components/layout/Sidebar";
import { CenterPanel } from "@/components/layout/CenterPanel";
import { RightRail } from "@/components/layout/RightRail";
import { Ticker } from "@/components/layout/Ticker";
import { AttributionFooter } from "@/components/layout/AttributionFooter";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export function DashboardShell() {
  return (
    <div className="flex h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:border focus:border-hairline focus:bg-panel focus:px-3 focus:py-1.5 focus:text-[13px] focus:text-ink"
      >
        Skip to main content
      </a>
      <div
        id="main-content"
        className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(440px,64vh)_auto_auto] overflow-y-auto lg:grid-cols-[280px_1fr_320px] lg:grid-rows-1 lg:overflow-hidden"
      >
        <div className="order-1 min-h-0 lg:order-2">
          <ErrorBoundary>
            <CenterPanel />
          </ErrorBoundary>
        </div>
        <div className="order-2 lg:order-1 lg:min-h-0">
          <ErrorBoundary>
            <Sidebar />
          </ErrorBoundary>
        </div>
        <div className="order-3 lg:order-3 lg:min-h-0">
          <ErrorBoundary>
            <RightRail />
          </ErrorBoundary>
        </div>
      </div>
      <ErrorBoundary fallback={null}>
        <Ticker />
      </ErrorBoundary>
      <AttributionFooter />
    </div>
  );
}
