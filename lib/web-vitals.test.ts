import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { isBot, parseVital, ROUTES, routeTemplate } from "./web-vitals";

/** Every page under app/, as its route (groups dropped). */
function pagesInApp(dir = "app"): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) return pagesInApp(path);
		if (entry.name !== "page.tsx") return [];
		const route = relative("app", dir)
			.split("/")
			.filter((segment) => segment && !/^\(.*\)$/.test(segment))
			.join("/");
		return [`/${route}`];
	});
}

describe("routeTemplate", () => {
	it("knows every page of the site", () => {
		expect([...ROUTES].sort()).toEqual(pagesInApp().sort());
	});

	it.each([
		["/", "/"],
		["/leaderboard", "/leaderboard"],
		["/leaderboard/", "/leaderboard"],
		["/result/3f2a7c1e-0000-4000-8000-000000000000", "/result/[id]"],
		["/typing/race/abc123", "/typing/race/[id]"],
		["/u/some_typist", "/u/[handle]"],
		["/profile/history/42", "/profile/history/[id]"],
	])("names %s as %s", (path, route) => {
		expect(routeTemplate(path)).toBe(route);
	});

	it("puts paths that aren't pages under other", () => {
		expect(routeTemplate("/wp-admin")).toBe("other");
		expect(routeTemplate("/result/a/b")).toBe("other");
		expect(routeTemplate("/u/")).toBe("other");
	});
});

describe("parseVital", () => {
	const lcp = { name: "LCP", value: 1234.5, rating: "good", route: "/" };

	it("accepts a vital as the browser sends it", () => {
		expect(parseVital(lcp)).toEqual(lcp);
		expect(
			parseVital({ name: "CLS", value: 0.08, rating: "good", route: "/daily" }),
		).toMatchObject({ name: "CLS", value: 0.08 });
	});

	it("files an unknown route under other, so it can't add series", () => {
		expect(parseVital({ ...lcp, route: "/result/123" })?.route).toBe("other");
	});

	it.each([
		["not an object", "LCP"],
		["null", null],
		["an unknown metric", { ...lcp, name: "FID" }],
		["a negative value", { ...lcp, value: -1 }],
		["a value that isn't a number", { ...lcp, value: "1200" }],
		["an infinite value", { ...lcp, value: Number.POSITIVE_INFINITY }],
		["an impossible time", { ...lcp, value: 10 * 60_000 }],
		["an impossible layout shift", { ...lcp, name: "CLS", value: 500 }],
		["an unknown rating", { ...lcp, rating: "great" }],
		["no route", { ...lcp, route: undefined }],
	])("refuses %s", (_, body) => {
		expect(parseVital(body)).toBeNull();
	});
});

describe("isBot", () => {
	it.each([
		"Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
		"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/140.0 Safari/537.36",
		"Mozilla/5.0 ... Chrome-Lighthouse",
	])("spots %s", (ua) => {
		expect(isBot(ua)).toBe(true);
	});

	it("lets browsers through", () => {
		expect(
			isBot(
				"Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
			),
		).toBe(false);
		expect(isBot("")).toBe(false);
	});
});
