import type { Metadata } from "next";
import "./globals.css";
import Dashboard from "@/components/Dashboard";

export const metadata: Metadata = {
  title: "Sellbird — Find clients, send the best offer",
  description: "Outreach platform: find clients, understand them, and send them the best offer with any AI and your Gmail accounts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
