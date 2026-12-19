import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Serv AI — Back-of-House OS",
    short_name: "Serv AI",
    description:
      "Zero-typing Back-of-House intelligence for Indian cafés. Voice stock counts, GST bill OCR, @ServAI ops chat, and live margin protection.",
    start_url: "/login",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F4F9F9",
    theme_color: "#F4F9F9",
    icons: [
      {
        src: "/serv-logo.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/serv-logo.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
