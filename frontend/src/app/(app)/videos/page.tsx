import type { Metadata } from "next";
import { Suspense } from "react";
import { VideosView } from "@/views/learn";
export const metadata: Metadata = { title: "Videos" };
export default function Page() { return <Suspense><VideosView /></Suspense>; }
