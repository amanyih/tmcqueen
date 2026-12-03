import { APIError } from "better-auth/api";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";
import { serverErrors } from "@/lib/telemetry/errors";

let reportAuthError: (error: unknown) => void;
let authLogger: typeof import("./auth").authLogger;

beforeAll(async () => {
	// The pool connects lazily; nothing here touches the database.
	vi.stubEnv("DATABASE_URL", "postgres://u:p@127.0.0.1:1/none");
	vi.stubEnv("BETTER_AUTH_SECRET", "test-secret-at-least-32-characters-long");
	({ reportAuthError, authLogger } = await import("./auth"));
});
afterAll(() => vi.unstubAllEnvs());

describe("Better Auth failures", () => {
	it("leave answers to the visitor (4xx) alone", () => {
		const log = vi.spyOn(logger, "error").mockImplementation(() => {});
		const capture = vi.spyOn(serverErrors, "capture");
		reportAuthError(
			new APIError("UNAUTHORIZED", { message: "Invalid password" }),
		);
		reportAuthError(new APIError("TOO_MANY_REQUESTS"));
		expect(log).not.toHaveBeenCalled();
		expect(capture).not.toHaveBeenCalled();
		vi.restoreAllMocks();
	});

	it("log and report anything else", () => {
		const log = vi.spyOn(logger, "error").mockImplementation(() => {});
		const capture = vi
			.spyOn(serverErrors, "capture")
			.mockReturnValue(undefined);
		const crash = new Error('relation "session" does not exist');
		reportAuthError(crash);
		const internal = new APIError("INTERNAL_SERVER_ERROR");
		reportAuthError(internal);
		expect(log).toHaveBeenCalledWith({ err: crash }, "auth request failed");
		expect(capture).toHaveBeenCalledWith(crash, { source: "auth" });
		expect(capture).toHaveBeenCalledWith(internal, { source: "auth" });
		vi.restoreAllMocks();
	});
});

describe("Better Auth's messages", () => {
	it("go to the site's log at their level, from warn up", () => {
		expect(authLogger.level).toBe("warn");
		const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});
		const error = vi.spyOn(logger, "error").mockImplementation(() => {});
		authLogger.log("warn", "Rate limit exceeded");
		const cause = new Error("smtp down");
		authLogger.log("error", "Failed to send email", cause, { extra: 1 });
		expect(warn).toHaveBeenCalledWith({}, "auth: Rate limit exceeded");
		expect(error).toHaveBeenCalledWith(
			{ err: cause },
			"auth: Failed to send email",
		);
		vi.restoreAllMocks();
	});
});
