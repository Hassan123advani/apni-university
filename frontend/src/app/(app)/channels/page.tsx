import type { Metadata } from "next";
import { Suspense } from "react";
import { Channels } from "@/views/channels";
export const metadata: Metadata = { title: "Teachers" };
export default function Page() { return <Suspense><Channels /></Suspense>; }
