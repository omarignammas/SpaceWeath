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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${condensed.variable} ${mono.variable} h-full`}
    >
      <body className="h-full min-h-screen bg-base font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
