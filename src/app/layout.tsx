import "./globals.css";
import type { Metadata, Viewport } from "next";
import RegisterSW from "@/components/RegisterSW";
import Heartbeat from "@/components/Heartbeat";

export const metadata: Metadata = {
  title: "Pace2Learn",
  appleWebApp: { capable: true, title: "Pace2Learn" },
  icons: { apple: "/icon-192.png" },
};
export const viewport: Viewport = { themeColor: "#080808" };

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <RegisterSW />
        <Heartbeat />
        {children}
      </body>
    </html>
  );
}