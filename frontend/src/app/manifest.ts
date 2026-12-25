import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Apni University", short_name: "Apni Uni", description: "The whole BSCS degree in one place", start_url: "/dashboard", scope: "/", display: "standalone", background_color: "#0c1533", theme_color: "#0c1533",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] };
}
