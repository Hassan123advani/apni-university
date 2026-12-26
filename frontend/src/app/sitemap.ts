import type { MetadataRoute } from "next";
import catalog from "@/data/catalog.json";
import { TOPICS } from "@/lib/topics";

const HOME = "https://apni-university.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: HOME, priority: 1 }, ...["subjects", "videos", "quiz", "labs", "compiler", "gpa", "channels", "privacy"].map(p => ({ url: `${HOME}/${p}`, priority: .6 })), ...catalog.map(s => ({ url: `${HOME}/subjects/${s.id}`, priority: .8 })), ...Object.keys(TOPICS).map(id => ({ url: `${HOME}/topics/${id}`, priority: .9 }))];
}
