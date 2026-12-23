import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LiquidDefs } from "@/components/LiquidLens";

export const metadata: Metadata = {
  title: { default: "AURO", template: "%s · AURO" },
  description: "Your life, learning and connections.",
  applicationName: "AURO",
};
export const viewport: Viewport = { themeColor: "#dfdfe5", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><LiquidDefs />{children}</body></html>;
}
