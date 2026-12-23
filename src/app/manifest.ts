import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "AURO", short_name: "AURO", description: "Your life, learning and connections.",
    start_url: "/auro", display: "standalone", background_color: "#dfdfe5", theme_color: "#dfdfe5",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
