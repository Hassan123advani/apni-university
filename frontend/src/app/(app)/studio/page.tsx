import type { Metadata } from "next";
import { Suspense } from "react";
import { Studio } from "@/views/channels";
export const metadata: Metadata = { title: "My channel" };
export default function Page() { return <Suspense><Studio /></Suspense>; }
