import { Footer } from "@/components/Footer";
import { MotionPreferences } from "@/components/MotionPreferences";
import { Navbar } from "@/components/Navbar";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const sans = localFont({
  src: "../fonts/ibm-plex-sans.woff2",
  weight: "400 600",
  variable: "--font-sans",
});
const heading = localFont({
  src: "../fonts/ibm-plex-sans-condensed-600.woff2",
  weight: "600",
  variable: "--font-heading",
});
const mono = localFont({
  src: [
    { path: "../fonts/ibm-plex-mono-400.woff2", weight: "400" },
    { path: "../fonts/ibm-plex-mono-600.woff2", weight: "600" },
  ],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://blusoc.vercel.app"),
  title: { default: "BLUSOC | Wazuh alerts, without the noise", template: "%s | BLUSOC" },
  description:
    "Open-source Wazuh rules that filter known noise, an adapter that opens the alerts that matter in DFIR-IRIS, and an installer for Ubuntu.",
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "BLUSOC" },
  twitter: { card: "summary_large_image" },
  keywords: [
    "SOC",
    "Detection Engineering",
    "Wazuh",
    "DFIR-IRIS",
    "Suricata",
    "Blue Team",
    "Threat Intelligence",
    "MITRE ATT&CK",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${heading.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-brand-canvas font-sans text-brand-text-primary antialiased flex flex-col relative overflow-x-hidden">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <Navbar />

        {/* Main Application Body */}
        <main id="main-content" className="flex-1 relative" tabIndex={-1}>
          <MotionPreferences>{children}</MotionPreferences>
        </main>

        {/* Global Application Footer */}
        <Footer />
      </body>
    </html>
  );
}
