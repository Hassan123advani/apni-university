import type { Metadata } from "next";
import { MyBooks } from "@/views/reader";

export const metadata: Metadata = { title: "My PDFs", description: "Open your own PDF, such as notes or a past paper, and ask the AI about every page." };
export default async function Page({ searchParams }: { searchParams: Promise<{ file?: string }> }) { return <MyBooks open={(await searchParams).file} />; }
