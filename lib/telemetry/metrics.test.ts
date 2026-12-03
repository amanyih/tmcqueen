import { afterEach, describe, expect, it } from "vitest";
import { inMemoryMetrics } from "@/tests/unit/otel";
import { telemetry } from "./metrics";

describe("web vital metrics", () => {
	let metrics: ReturnType<typeof inMemoryMetrics>;
	afterEach(() => metrics.stop());

	it("records each vital in its own histogram, by route and rating", async () => {
		metrics = inMemoryMetrics();
		telemetry.webVital({
			name: "LCP",
			value: 1200,
			rating: "good",
			route: "/",
		});
		telemetry.webVital({
			name: "LCP",
			value: 4100,
			rating: "poor",
			route: "/",
		});
		telemetry.webVital({
			name: "INP",
			value: 80,
			rating: "good",
			route: "/typing/practice",
		});
		telemetry.webVital({
			name: "CLS",
			value: 0.02,
			rating: "good",
			route: "/daily",
		});
		expect(await metrics.histogram("tmcqueen.webvital.lcp")).toEqual({
			count: 2,
			sum: 5300,
			unit: "ms",
		});
		expect(
			await metrics.histogram("tmcqueen.webvital.lcp", { rating: "poor" }),
		).toMatchObject({ count: 1 });
		expect(
			await metrics.histogram("tmcqueen.webvital.inp", {
				route: "/typing/practice",
			}),
		).toMatchObject({ count: 1, sum: 80 });
		expect(await metrics.histogram("tmcqueen.webvital.cls")).toMatchObject({
			count: 1,
			unit: "1",
		});
	});

	it("follows a newly registered meter provider", async () => {
		const first = inMemoryMetrics();
		telemetry.webVital({ name: "TTFB", value: 90, rating: "good", route: "/" });
		await first.stop();
		metrics = inMemoryMetrics();
		telemetry.webVital({ name: "FCP", value: 700, rating: "good", route: "/" });
		expect(await metrics.histogram("tmcqueen.webvital.fcp")).toMatchObject({
			count: 1,
		});
		expect(await metrics.histogram("tmcqueen.webvital.ttfb")).toMatchObject({
			count: 0,
		});
	});
});
