import type { Metadata, Viewport } from "next";
import { Noto_Nastaliq_Urdu, Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const body = Red_Hat_Text({ variable: "--font-body", subsets: ["latin"], style: ["normal", "italic"] });
const heading = Red_Hat_Display({ variable: "--font-heading", subsets: ["latin"] });
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], weight: ["700"], preload: false });

export const metadata: Metadata = {
  title: { default: "Apni University: the whole BSCS degree in one place", template: "%s | Apni University" },
  description: "Free notes, videos, important questions, quizzes, coding labs, an AI tutor and seniors who help, for every BSCS subject.",
  metadataBase: new URL("https://apni-university.vercel.app"), openGraph: { title: "Apni University", description: "The whole BSCS degree in one place: notes, videos, AI quizzes, exams and coding labs.", images: ["/img/share.jpg"] },
  applicationName: "Apni University", appleWebApp: { capable: true, title: "Apni University" },
};
export const viewport: Viewport = { themeColor: "#0c1533", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${body.variable} ${heading.variable} ${urdu.variable} antialiased`}><body><SessionProvider>{children}</SessionProvider></body></html>;
}
