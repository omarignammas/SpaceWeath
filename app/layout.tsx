import type { Metadata } from "next";
import { Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const condensed = Barlow_Condensed({
  variable: "--font-condensed",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono-data",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Terra Watch — global weather & hazard monitor",
  description:
    "Real-time global weather and natural-hazard monitoring: earthquakes, tsunamis, cyclones, wildfires and volcanic activity on an interactive 3D globe.",
};

// Runs before hydration so the correct theme is already on <html> for the
// very first paint — otherwise the page would flash dark (the SSR default)
// before React mounts and corrects it. Keep the storage key in sync with
// THEME_STORAGE_KEY in store/useAppStore.ts (a literal string, not an
// import — this executes as a raw inline script, not a bundled module).
const THEME_BOOTSTRAP_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("terra-watch:theme");
    var theme = stored === "light" || stored === "dark" ? stored : "dark";
    document.documentElement.dataset.theme = theme;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${condensed.variable} ${mono.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="h-full min-h-screen bg-base font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
