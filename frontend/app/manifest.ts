import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MyPlane — Personal planning",
    short_name: "MyPlane",
    description: "Plan your days, weeks, months, and years.",
    start_url: "/en/dashboard",
    display: "standalone",
    background_color: "#f7f8f6",
    theme_color: "#f7f8f6",
    icons: [
      { src: "/icons/myplane.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" },
    ],
  };
}
