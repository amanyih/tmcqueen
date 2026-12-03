import { describe, expect, it, vi } from "vitest";
import { forwardEnvelope, sentryProject } from "./tunnel";

const DSN = "https://publickey@o123.ingest.sentry.io/456";
const envelope = (dsn: string | undefined = DSN) =>
	`${JSON.stringify({ event_id: "abc", dsn })}\n{"type":"event"}\n{"message":"x"}`;

const upstream = (status = 200) =>
	vi.fn(
		async (_url: string | URL | Request, _init?: RequestInit) =>
			new Response(null, { status }),
	);

describe("sentryProject", () => {
	it("reads the ingest host and project from a DSN", () => {
		expect(sentryProject(DSN)).toEqual({
			host: "https://o123.ingest.sentry.io",
			projectId: "456",
		});
	});

	it.each([
		undefined,
		"",
		"not a url",
		"https://o123.ingest.sentry.io/456",
		"https://key@o123.ingest.sentry.io/abc",
		"ftp://key@host/1",
	])("refuses %s", (dsn) => {
		expect(sentryProject(dsn)).toBeNull();
	});
});

describe("forwardEnvelope", () => {
	it("passes the envelope to the project's ingest endpoint", async () => {
		const send = upstream(200);
		expect(await forwardEnvelope(envelope(), DSN, send)).toBe(200);
		expect(send).toHaveBeenCalledWith(
			"https://o123.ingest.sentry.io/api/456/envelope/",
			expect.objectContaining({ method: "POST", body: envelope() }),
		);
	});

	it("returns Sentry's answer (e.g. its rate limit)", async () => {
		expect(await forwardEnvelope(envelope(), DSN, upstream(429))).toBe(429);
	});

	it("is off without a DSN", async () => {
		const send = upstream();
		expect(await forwardEnvelope(envelope(), undefined, send)).toBe(404);
		expect(send).not.toHaveBeenCalled();
	});

	it.each([
		["another project", envelope("https://k@o123.ingest.sentry.io/999")],
		["another host", envelope("https://k@evil.example/456")],
		["no DSN in the header", `{"event_id":"abc"}\n{}`],
		["a header that isn't JSON", "hello\n{}"],
		["no header at all", ""],
	])("refuses %s", async (_, body) => {
		const send = upstream();
		expect(await forwardEnvelope(body, DSN, send)).toBe(400);
		expect(send).not.toHaveBeenCalled();
	});

	it("refuses an envelope over 512 KB", async () => {
		const send = upstream();
		const big = `${envelope()}${"x".repeat(512 * 1024)}`;
		expect(await forwardEnvelope(big, DSN, send)).toBe(413);
		expect(send).not.toHaveBeenCalled();
	});

	it("answers 502 when Sentry can't be reached", async () => {
		const send = vi.fn(async () => {
			throw new TypeError("fetch failed");
		});
		expect(await forwardEnvelope(envelope(), DSN, send)).toBe(502);
	});
});
