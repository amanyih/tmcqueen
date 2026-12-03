import * as Sentry from "@sentry/node";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { inMemoryTracing } from "@/tests/unit/otel";
import { captureSentry, DSN } from "@/tests/unit/sentry";
import { initErrorReporting, serverErrors } from "./errors";

describe("server error reports", () => {
	afterEach(() => Sentry.close());

	it("stay off without a DSN; capturing is then a no-op", () => {
		expect(initErrorReporting({})).toBe(false);
		expect(serverErrors.capture(new Error("x"), { source: "render" })).toBe(
			undefined,
		);
	});

	describe("with a DSN", () => {
		let sent: ReturnType<typeof captureSentry>;
		const tracing = inMemoryTracing();

		beforeEach(() => {
			sent = captureSentry();
			initErrorReporting(
				{ SENTRY_DSN: DSN, GIT_SHA: "abc123", NODE_ENV: "production" },
				{ transport: sent.transport },
			);
		});

		it("report the error with where it happened and the build", async () => {
			const id = serverErrors.capture(new Error("hudson unreachable"), {
				source: "render",
				route: "/result/[id]",
				digest: "2938471",
				userId: "user-1",
			});
			await Sentry.flush(1000);
			expect(id).toEqual(expect.any(String));
			expect(sent.events).toHaveLength(1);
			const [event] = sent.events;
			expect(event.exception.values[0]).toMatchObject({
				type: "Error",
				value: "hudson unreachable",
			});
			expect(event.tags).toEqual({
				source: "render",
				route: "/result/[id]",
				digest: "2938471",
			});
			expect(event.user).toEqual({ id: "user-1" });
			expect(event.release).toBe("abc123");
			expect(event.environment).toBe("production");
		});

		it("link the report to the active trace", async () => {
			let traceId = "";
			tracing.tracer.startActiveSpan("GET /api/auth/[...all]", (span) => {
				traceId = span.spanContext().traceId;
				serverErrors.capture(new Error("x"), { source: "auth" });
				span.end();
			});
			await Sentry.flush(1000);
			expect(sent.events[0].tags.trace_id).toBe(traceId);
		});

		it("never carry an email address", async () => {
			const email = ["ada", "example.com"].join("@");
			serverErrors.capture(new Error(`no mailbox ${email}`), {
				source: "auth",
			});
			await Sentry.flush(1000);
			expect(JSON.stringify(sent.events)).not.toContain(email);
			expect(sent.events[0].exception.values[0].value).toBe(
				"no mailbox [email]",
			);
		});

		it("send what's queued on flush", async () => {
			serverErrors.capture(new Error("late"), { source: "route" });
			await serverErrors.flush();
			expect(sent.events).toHaveLength(1);
		});
	});
});
