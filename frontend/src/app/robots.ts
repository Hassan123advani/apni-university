import { site } from "@/lib/site";
import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/profile", "/chat", "/exam", "/studio"] }, sitemap: site + "/sitemap.xml" };
}
