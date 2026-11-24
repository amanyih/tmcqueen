/** Hudson's API base, for server-side fetches (link previews). */
export function hudsonServerUrl() {
	return (
		process.env.HUDSON_INTERNAL_URL ??
		process.env.NEXT_PUBLIC_BACKEND_URL ??
		"http://localhost:5000/api"
	).replace(/\/$/, "");
}

/** This site's public origin, for absolute links in previews. */
export function siteUrl() {
	return (
		process.env.NEXT_PUBLIC_SITE_URL ??
		process.env.BETTER_AUTH_URL ??
		// Set at build time (Docker build arg), so prerendered pages, robots
		// and the sitemap get the public address too.
		process.env.NEXT_PUBLIC_BETTER_AUTH_URL ??
		"http://localhost:3000"
	).replace(/\/$/, "");
}
