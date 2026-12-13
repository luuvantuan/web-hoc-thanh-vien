import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Cho phép cài web thành app trên Android và iOS (PWA).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE.name,
    short_name: SITE.name,
    description: SITE.seoDescription,
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "vi",
    background_color: "#ffffff",
    theme_color: "#e2531b",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
