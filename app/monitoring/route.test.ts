import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const DSN = "https://publickey@o123.ingest.sentry.io/456";
const envelope = `${JSON.stringify({ dsn: DSN })}\n{"type":"event"}\n{}`;
const post = (body: string) =>
	POST(new Request("http://localhost/monitoring", { method: "POST", body }));

describe("POST /monitoring", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	it("is not there when browser reporting is off", async () => {
		vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");
		expect((await post(envelope)).status).toBe(404);
	});

	it("forwards the site's own reports to Sentry", async () => {
		vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);
		const upstream = vi.fn(async () => new Response(null, { status: 200 }));
		vi.stubGlobal("fetch", upstream);
		expect((await post(envelope)).status).toBe(200);
		expect(upstream).toHaveBeenCalledWith(
			"https://o123.ingest.sentry.io/api/456/envelope/",
			expect.objectContaining({ body: envelope }),
		);
	});
});
