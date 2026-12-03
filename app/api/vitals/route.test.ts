import { afterEach, describe, expect, it } from "vitest";
import { inMemoryMetrics } from "@/tests/unit/otel";
import { POST } from "./route";

const BROWSER =
	"Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";

const send = (body: string, userAgent = BROWSER) =>
	POST(
		new Request("http://localhost/api/vitals", {
			method: "POST",
			headers: { "user-agent": userAgent },
			body,
		}),
	);

const lcp = JSON.stringify({
	name: "LCP",
	value: 1800,
	rating: "good",
	route: "/leaderboard",
});

describe("POST /api/vitals", () => {
	let metrics: ReturnType<typeof inMemoryMetrics>;
	afterEach(() => metrics.stop());

	it("records a visitor's vital", async () => {
		metrics = inMemoryMetrics();
		expect((await send(lcp)).status).toBe(204);
		expect(
			await metrics.histogram("tmcqueen.webvital.lcp", {
				route: "/leaderboard",
				rating: "good",
			}),
		).toMatchObject({ count: 1, sum: 1800 });
	});

	it.each([
		["a crawler's", lcp, "Googlebot/2.1"],
		["a malformed", "{not json", BROWSER],
		["an invalid", JSON.stringify({ name: "LCP", value: -5 }), BROWSER],
		["an oversized", `${lcp}${" ".repeat(2048)}`, BROWSER],
	])("ignores %s report, answering the same", async (_, body, ua) => {
		metrics = inMemoryMetrics();
		expect((await send(body, ua)).status).toBe(204);
		expect(await metrics.histogram("tmcqueen.webvital.lcp")).toMatchObject({
			count: 0,
		});
	});
});
