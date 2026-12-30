import { site } from "@/lib/site";
import type { Metadata, Viewport } from "next";
import { Noto_Nastaliq_Urdu, Red_Hat_Display, Red_Hat_Text } from "next/font/google";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

const body = Red_Hat_Text({ variable: "--font-body", subsets: ["latin"], style: ["normal", "italic"] });
const heading = Red_Hat_Display({ variable: "--font-heading", subsets: ["latin"] });
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-nastaliq", subsets: ["arabic"], weight: ["400", "700"], preload: false });

export const metadata: Metadata = {
  title: { default: "Taleem | School, college and GU Tech BSCS", template: "%s | Taleem" },
  description: "Free notes, official textbooks, important questions, AI quizzes, exams and an AI tutor for every board of Pakistan, class 1 to 12, O and A Level, and the whole BSCS degree.",
  metadataBase: new URL(site), openGraph: { title: "Taleem", description: "School, college and BSCS in one place: notes, textbooks, AI quizzes, exams and an AI tutor for every board of Pakistan.", images: ["/taleem-share.png"] },
  icons: { icon: "/taleem.svg", apple: "/taleem-192.png" }, applicationName: "Taleem", appleWebApp: { capable: true, title: "Taleem" },
};
export const viewport: Viewport = { themeColor: "#0c1533", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${body.variable} ${heading.variable} ${urdu.variable} antialiased`}><body><SessionProvider>{children}</SessionProvider></body></html>;
}
