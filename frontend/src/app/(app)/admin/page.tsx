import type { Metadata } from "next";
import { Suspense } from "react";
import { Admin } from "@/views/admin";
export const metadata: Metadata = { title: "Admin" };
export default function Page() { return <Suspense><Admin /></Suspense>; }
