import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ORBIT — Your Learning Universe",
  description: "A personal universe for learning, connected knowledge, and scientific discovery.",
  applicationName: "ORBIT",
  icons: {
    icon: "/Orbit-learning/assets/orbit.svg"
  }
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
