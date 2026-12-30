import type { Metadata } from "next";
import { Whiteboard } from "@/components/Whiteboard";

export const metadata: Metadata = { title: "Whiteboard", description: "Draw diagrams, explain a lesson and save your work to a PNG." };
export default function Page() { return <Whiteboard />; }
