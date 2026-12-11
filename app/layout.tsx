import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: "VCT Standings",
  description:
    "Predict VCT group stage results and see which Valorant teams make playoffs.",
  keywords:
    "VCT, Valorant, esports, standings, predictions, Valorant Champions Tour",
  icons: {
    icon: "/vct_logo.png",
    shortcut: "/vct_logo.png",
    apple: "/vct_logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0e13",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="min-h-screen">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
