import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "CampusSaathi", short_name: "CampusSaathi", description: "The whole BSCS degree in one place", start_url: "/dashboard", scope: "/", display: "standalone", background_color: "#eef2f9", theme_color: "#1b2a6b",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
}
