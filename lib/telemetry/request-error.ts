import type { Instrumentation } from "next";
import { logger } from "@/lib/logger";
import { serverErrors } from "./errors";
import { withoutQuery } from "./scrub";

type Args = Parameters<Instrumentation.onRequestError>;

/** Logs a failed request once and reports it, tagged with its digest. */
export function reportRequestError(
	error: Args[0],
	request: Args[1],
	context: Args[2],
) {
	const digest =
		error && typeof error === "object" && "digest" in error
			? String(error.digest)
			: undefined;
	const header = request.headers["x-request-id"];
	const requestId = typeof header === "string" ? header : undefined;
	logger.error(
		{
			err: error,
			digest,
			route: context.routePath,
			routeType: context.routeType,
			method: request.method,
			path: withoutQuery(request.path),
		},
		"request failed",
	);
	serverErrors.capture(error, {
		source: context.routeType,
		route: context.routePath,
		digest,
		requestId,
	});
}
