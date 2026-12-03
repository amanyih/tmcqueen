import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/types/api-error";
import { createReporter, isUnexpected } from "./client";
import { scrub } from "./scrub";

const DSN = "https://publickey@o123.ingest.sentry.io/456";

/** A stand-in for @sentry/browser that records what it's asked to do. */
function fakeSentry() {
	const integration = (name: string) => () => ({ name });
	const sentry = {
		init: vi.fn(),
		captureException: vi.fn(() => "event-1"),
		eventFiltersIntegration: integration("EventFilters"),
		functionToStringIntegration: integration("FunctionToString"),
		browserApiErrorsIntegration: integration("BrowserApiErrors"),
		globalHandlersIntegration: integration("GlobalHandlers"),
		linkedErrorsIntegration: integration("LinkedErrors"),
		dedupeIntegration: integration("Dedupe"),
		httpContextIntegration: integration("HttpContext"),
	};
	const load = vi.fn(
		async () => sentry as unknown as typeof import("@sentry/browser"),
	);
	return { sentry, load };
}

describe("error reporter (browser)", () => {
	describe("without a DSN", () => {
		it("loads nothing and sends nothing", async () => {
			const { load } = fakeSentry();
			const reporter = createReporter({ dsn: undefined, load });
			expect(await reporter.start()).toBeNull();
			expect(await reporter.report(new Error("x"), { source: "page" })).toBe(
				undefined,
			);
			expect(load).not.toHaveBeenCalled();
		});

		it("still gives hudson's request id as the reference", async () => {
			const reporter = createReporter({ dsn: undefined });
			const error = new ApiError("Boom", 500, {}, "req-1");
			expect(await reporter.report(error, { source: "query" })).toBe("req-1");
			expect(reporter.recentReference()).toBe("req-1");
		});
	});

	describe("with a DSN", () => {
		it("starts once, through the site's tunnel, collecting nothing personal", async () => {
			const { sentry, load } = fakeSentry();
			const reporter = createReporter({
				dsn: DSN,
				release: "abc123",
				environment: "production",
				load,
			});
			await reporter.start();
			await reporter.start();
			expect(load).toHaveBeenCalledTimes(1);
			expect(sentry.init).toHaveBeenCalledTimes(1);
			const options = sentry.init.mock.calls[0][0];
			expect(options).toMatchObject({
				dsn: DSN,
				tunnel: "/monitoring",
				release: "abc123",
				environment: "production",
				defaultIntegrations: false,
				beforeSend: scrub,
				dataCollection: {
					userInfo: false,
					cookies: false,
					httpHeaders: false,
					httpBodies: [],
					urlQueryParams: false,
				},
			});
			// Errors only: nothing that records clicks, console or calls.
			expect(options.integrations.map((i: { name: string }) => i.name)).toEqual(
				[
					"EventFilters",
					"FunctionToString",
					"BrowserApiErrors",
					"GlobalHandlers",
					"LinkedErrors",
					"Dedupe",
					"HttpContext",
				],
			);
		});

		it("reports an error and gives its report id as the reference", async () => {
			const { sentry, load } = fakeSentry();
			const reporter = createReporter({ dsn: DSN, load });
			const error = new Error("render failed");
			expect(await reporter.report(error, { source: "page" })).toBe("event-1");
			expect(sentry.captureException).toHaveBeenCalledWith(error, {
				tags: { source: "page" },
			});
			expect(reporter.recentReference()).toBe("event-1");
		});

		it("tags an API failure with hudson's request id", async () => {
			const { sentry, load } = fakeSentry();
			const reporter = createReporter({ dsn: DSN, load });
			await reporter.report(new ApiError("Boom", 502, "<html>", "req-9"), {
				source: "query",
			});
			expect(sentry.captureException).toHaveBeenCalledWith(
				expect.any(ApiError),
				{ tags: { source: "query", request_id: "req-9" } },
			);
		});

		it("doesn't report again what the server reported (it has a digest)", async () => {
			const { sentry, load } = fakeSentry();
			const reporter = createReporter({ dsn: DSN, load });
			const reference = await reporter.report(new Error("x"), {
				source: "page",
				digest: "1234567",
			});
			expect(reference).toBe("1234567");
			expect(sentry.captureException).not.toHaveBeenCalled();
			expect(reporter.recentReference()).toBe("1234567");
		});

		it("carries on when the SDK can't be downloaded (an ad blocker)", async () => {
			const reporter = createReporter({
				dsn: DSN,
				load: () => Promise.reject(new Error("blocked")),
			});
			expect(await reporter.start()).toBeNull();
			expect(await reporter.report(new Error("x"), { source: "page" })).toBe(
				undefined,
			);
		});
	});

	it("forgets a reference after ten minutes", async () => {
		const reporter = createReporter({ dsn: undefined });
		await reporter.report(new Error("x"), { source: "page", digest: "d1" });
		const now = Date.now();
		expect(reporter.recentReference(now + 9 * 60_000)).toBe("d1");
		expect(reporter.recentReference(now + 11 * 60_000)).toBeUndefined();
	});

	it("has nothing to attach before any error", () => {
		expect(createReporter({ dsn: DSN }).recentReference()).toBeUndefined();
	});
});

describe("isUnexpected", () => {
	it("counts bugs and hudson's server errors", () => {
		expect(isUnexpected(new TypeError("x is undefined"))).toBe(true);
		expect(isUnexpected(new ApiError("Boom", 500, { message: "Boom" }))).toBe(
			true,
		);
		expect(isUnexpected(new ApiError("Bad gateway", 502, "<html>"))).toBe(true);
	});

	it("leaves out answers to the visitor and lost connections", () => {
		expect(isUnexpected(new ApiError("Not found", 404, {}))).toBe(false);
		expect(isUnexpected(new ApiError("Slow down", 429, {}))).toBe(false);
		expect(isUnexpected(new ApiError("Network Error", 500))).toBe(false);
	});
});
