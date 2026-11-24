import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/urls";

/**
 * Public pages are crawlable; personal and admin pages aren't. Card images
 * under /api/card stay allowed: link-preview bots honour robots.txt.
 */
export default function robots(): MetadataRoute.Robots {
	return {
		rules: {
			userAgent: "*",
			allow: "/",
			disallow: ["/api/auth/", "/settings", "/profile", "/growth", "/admin"],
		},
		sitemap: `${siteUrl()}/sitemap.xml`,
	};
}
