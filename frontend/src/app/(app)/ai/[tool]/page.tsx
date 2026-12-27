import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui";
import { TOOL_IDS, TOOLS, type ToolId } from "@/lib/tools";
import { ToolView } from "@/views/tools";

type Props = { params: Promise<{ tool: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => TOOL_IDS.map(tool => ({ tool }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { tool } = await params, t = TOOLS[tool as ToolId]; return t ? { title: t.name, description: t.about, alternates: { canonical: "/ai/" + tool } } : {}; }
export default async function Page({ params }: Props) { const { tool } = await params; if (!TOOLS[tool as ToolId]) notFound(); return <Suspense fallback={<Loading />}><ToolView id={tool as ToolId} /></Suspense>; }
