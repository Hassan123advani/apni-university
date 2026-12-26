import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/dashboard", "/profile", "/chat", "/exam", "/studio"] }, sitemap: "https://apni-university.vercel.app/sitemap.xml" };
}
