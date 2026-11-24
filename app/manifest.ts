import type { MetadataRoute } from "next";

/** Installable as an app (no offline mode: tests and races need the API). */
export default function manifest(): MetadataRoute.Manifest {
	return {
		name: "Keys",
		short_name: "Keys",
		description:
			"Typing tests, practice that targets your weak keys, and live races.",
		start_url: "/typing/practice",
		display: "standalone",
		background_color: "#fcfbfb",
		theme_color: "#fcfbfb",
		icons: [
			{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
			{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
			{
				src: "/icons/maskable-512.png",
				sizes: "512x512",
				type: "image/png",
				purpose: "maskable",
			},
		],
	};
}
