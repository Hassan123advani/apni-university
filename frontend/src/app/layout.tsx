import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Noto_Nastaliq_Urdu, Schibsted_Grotesk } from "next/font/google";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const body = Atkinson_Hyperlegible_Next({ variable: "--font-body", subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], adjustFontFallback: false });
const heading = Schibsted_Grotesk({ variable: "--font-heading", subsets: ["latin"] });
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], weight: ["700"], preload: false });

export const metadata: Metadata = {
  title: { default: "CampusSaathi: the whole BSCS degree in one place", template: "%s | CampusSaathi" },
  description: "Free notes, videos, important questions, quizzes, coding labs, an AI tutor and seniors who help, for every BSCS subject.",
  applicationName: "CampusSaathi", appleWebApp: { capable: true, title: "CampusSaathi" },
};
export const viewport: Viewport = { themeColor: "#1b2a6b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${body.variable} ${heading.variable} ${urdu.variable} antialiased`}><body><SessionProvider>{children}</SessionProvider></body></html>;
}
