import programmeCourses from "@/data/programme-courses.json";
import library from "@/data/library.json";
import { site } from "@/lib/site";
import type { MetadataRoute } from "next";
import { TOOL_IDS } from "@/lib/tools";
import catalog from "@/data/catalog.json";
import { BOOKS, PAPERS, chapterIds, classSubjectIds, tracks } from "@/lib/courses";
import { TOPICS } from "@/lib/topics";

const HOME = site;
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: HOME, priority: 1 }, ...["classes", "books", "tour", "whiteboard", "tutor", ...TOOL_IDS.map(t => "ai/" + t), "subjects", "videos", "quiz", "labs", "compiler", "gpa", "channels", "classroom", "privacy"].map(p => ({ url: `${HOME}/${p}`, priority: .6 })), ...tracks.map(t => ({ url: `${HOME}/classes/${t}`, priority: .9 })), ...[...catalog.map(s => s.id), ...programmeCourses.map(s => s.id), ...classSubjectIds].map(id => ({ url: `${HOME}/subjects/${id}`, priority: .8 })), ...chapterIds.map(id => ({ url: `${HOME}/topics/${id}`, priority: .7 })), ...library.map(b => ({ url: `${HOME}/books/${b.id}`, priority: .8 })), ...BOOKS.filter(b => !b.old).map(b => ({ url: `${HOME}/books/${b.id}`, priority: .5 })), ...PAPERS.filter(p => p.id).map(p => ({ url: `${HOME}/papers/${p.id}`, priority: .5 })), ...Object.keys(TOPICS).map(id => ({ url: `${HOME}/topics/${id}`, priority: .9 }))];
}
