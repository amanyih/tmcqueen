import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/urls";

/** The site's public pages (profiles and races are reached by link). */
export default function sitemap(): MetadataRoute.Sitemap {
	const site = siteUrl();
	const pages: [path: string, priority: number][] = [
		["", 1],
		["/typing/practice", 0.9],
		["/typing/race", 0.8],
		["/leaderboard", 0.7],
		["/daily", 0.8],
		["/about", 0.5],
		["/privacy", 0.2],
		["/terms", 0.2],
		["/signup", 0.4],
		["/login", 0.3],
	];
	return pages.map(([path, priority]) => ({
		url: `${site}${path}`,
		changeFrequency:
			path === "/leaderboard" || path === "/daily" ? "daily" : "weekly",
		priority,
	}));
}
