import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DAMAI KANTIN",
    short_name: "Damai Kantin",
    description: "Sistem Manajemen Bisnis DAMAI KANTIN",
    start_url: "/",
    display: "standalone",
    background_color: "#f2efe9",
    theme_color: "#013434",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
