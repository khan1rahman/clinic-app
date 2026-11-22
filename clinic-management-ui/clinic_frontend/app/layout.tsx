import type { Metadata } from "next";
import ActionToastHost from "./components/action-toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clinic Management",
  description: "Local clinic management dashboard"
};

export default function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <ActionToastHost />
      </body>
    </html>
  );
}
