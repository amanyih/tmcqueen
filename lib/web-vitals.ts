/**
 * Web vitals from visitors' browsers, sent to /api/vitals and recorded as
 * metrics (first-party: nothing goes to an analytics service). Pages are
 * named by their route, never their URL, so ids and handles stay out.
 */

export const VITAL_NAMES = ["LCP", "INP", "CLS", "FCP", "TTFB"] as const;
export type VitalName = (typeof VITAL_NAMES)[number];
const RATINGS = ["good", "needs-improvement", "poor"] as const;

export type Vital = {
	name: VitalName;
	value: number;
	rating: (typeof RATINGS)[number];
	route: string;
};

/** Every page of the site (tested against app/). */
export const ROUTES = [
	"/",
	"/about",
	"/admin",
	"/admin/feedback",
	"/admin/growth",
	"/admin/practice",
	"/admin/races",
	"/admin/retention",
	"/admin/system",
	"/daily",
	"/extension/link",
	"/growth",
	"/leaderboard",
	"/login",
	"/privacy",
	"/profile",
	"/profile/history",
	"/profile/history/[id]",
	"/reset-password",
	"/result/[id]",
	"/settings",
	"/signup",
	"/terms",
	"/typing/practice",
	"/typing/race",
	"/typing/race/[id]",
	"/u/[handle]",
] as const;

const MATCHERS = ROUTES.map((route) => ({
	route,
	pattern: new RegExp(`^${route.replace(/\[[^/\]]+\]/g, "[^/]+")}$`),
}));

/** The route a path belongs to, or "other" (a 404, say). */
export function routeTemplate(pathname: string): string {
	const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
	return MATCHERS.find(({ pattern }) => pattern.test(path))?.route ?? "other";
}

/** Upper bounds: anything beyond is a broken measurement. */
const MAX: Record<VitalName, number> = {
	LCP: 120_000,
	INP: 120_000,
	FCP: 120_000,
	TTFB: 120_000,
	CLS: 100,
};

/** A vital as the browser sent it, or null if it isn't one. */
export function parseVital(body: unknown): Vital | null {
	if (!body || typeof body !== "object") return null;
	const { name, value, rating, route } = body as Record<string, unknown>;
	if (!VITAL_NAMES.includes(name as VitalName)) return null;
	if (
		typeof value !== "number" ||
		!Number.isFinite(value) ||
		value < 0 ||
		value > MAX[name as VitalName]
	)
		return null;
	if (!RATINGS.includes(rating as Vital["rating"])) return null;
	if (typeof route !== "string") return null;
	return {
		name: name as VitalName,
		value,
		rating: rating as Vital["rating"],
		route: (ROUTES as readonly string[]).includes(route) ? route : "other",
	};
}

/** Crawlers and audit tools: their numbers aren't visitors' experience. */
export const isBot = (userAgent = "") =>
	/bot|crawl|spider|slurp|lighthouse|pagespeed|headless/i.test(userAgent);
