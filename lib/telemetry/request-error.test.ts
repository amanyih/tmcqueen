import * as Sentry from "@sentry/node";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";
import { captureSentry, DSN } from "@/tests/unit/sentry";
import { initErrorReporting } from "./errors";
import { reportRequestError } from "./request-error";

const request = {
	path: "/reset-password?token=secret",
	method: "GET",
	headers: { "x-request-id": "req-7", cookie: "session=1" },
};
const context = {
	routerKind: "App Router" as const,
	routePath: "/reset-password",
	routeType: "render" as const,
	revalidateReason: undefined,
};

describe("reportRequestError", () => {
	let sent: ReturnType<typeof captureSentry>;
	beforeEach(() => {
		sent = captureSentry();
		initErrorReporting({ SENTRY_DSN: DSN }, { transport: sent.transport });
	});
	afterEach(async () => {
		await Sentry.close();
		vi.restoreAllMocks();
	});

	it("logs the failure once, without the query string", () => {
		const log = vi.spyOn(logger, "error").mockImplementation(() => {});
		const error = Object.assign(new Error("render failed"), {
			digest: "4242",
		});
		reportRequestError(error, request, context);
		expect(log).toHaveBeenCalledTimes(1);
		expect(log).toHaveBeenCalledWith(
			{
				err: error,
				digest: "4242",
				route: "/reset-password",
				routeType: "render",
				method: "GET",
				path: "/reset-password",
			},
			"request failed",
		);
	});

	it("reports it with its route, digest and request id", async () => {
		vi.spyOn(logger, "error").mockImplementation(() => {});
		reportRequestError(
			Object.assign(new Error("render failed"), { digest: "4242" }),
			request,
			context,
		);
		await Sentry.flush(1000);
		expect(sent.events).toHaveLength(1);
		expect(sent.events[0].tags).toEqual({
			source: "render",
			route: "/reset-password",
			digest: "4242",
			request_id: "req-7",
		});
		expect(JSON.stringify(sent.events[0])).not.toMatch(/secret|session=1/);
	});

	it("copes with something thrown that isn't an Error", async () => {
		vi.spyOn(logger, "error").mockImplementation(() => {});
		reportRequestError(
			"plain string",
			{ ...request, headers: {} },
			{
				...context,
				routeType: "action",
			},
		);
		await Sentry.flush(1000);
		expect(sent.events[0].tags).toEqual({
			source: "action",
			route: "/reset-password",
		});
	});
});
