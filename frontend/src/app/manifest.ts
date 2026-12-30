import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "Taleem", short_name: "Taleem", description: "School, college and BSCS in one place", start_url: "/dashboard", scope: "/", display: "standalone", background_color: "#0c1533", theme_color: "#0c1533",
    icons: [{ src: "/taleem.svg", sizes: "any", type: "image/svg+xml" }, { src: "/taleem-192.png", sizes: "192x192", type: "image/png" }, { src: "/taleem-512.png", sizes: "512x512", type: "image/png" }] };
}
