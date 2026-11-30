import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import ActionToastHost from "./components/action-toast";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  title: "Clinic Management",
  description: "Local clinic management dashboard"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${cormorantGaramond.variable}`}>
      <body>
        {children}
        <ActionToastHost />
      </body>
    </html>
  );
}
