/**
 * Server error reports (Sentry): render and route handler failures
 * (instrumentation.ts onRequestError) and Better Auth's unexpected errors.
 * Errors only; OpenTelemetry owns tracing. Each report carries the trace
 * id, so it leads to the request's trace and logs. Off unless SENTRY_DSN
 * is set. A report names the user by id only, without request data.
 */
import { trace } from "@opentelemetry/api";
import type { NodeOptions } from "@sentry/node";
import * as Sentry from "@sentry/node";
import { release } from "./release";
import { scrub } from "./scrub";

type Env = Record<string, string | undefined>;

export type ServerErrorContext = {
	/** Where it happened: render, route, action, auth... */
	source: string;
	/** The route's file path, e.g. /result/[id]. */
	route?: string;
	/** Next.js's digest, shown to the visitor on the error page. */
	digest?: string;
	requestId?: string;
	userId?: string;
};

export function initErrorReporting(
	env: Env = process.env,
	options: { transport?: NodeOptions["transport"] } = {},
) {
	if (!env.SENTRY_DSN) return false;
	Sentry.initWithoutDefaultIntegrations({
		dsn: env.SENTRY_DSN,
		release: release(env),
		environment: env.SENTRY_ENVIRONMENT || env.NODE_ENV || "development",
		dataCollection: {
			userInfo: false,
			cookies: false,
			httpHeaders: false,
			httpBodies: [],
			urlQueryParams: false,
		},
		integrations: [
			Sentry.eventFiltersIntegration(),
			Sentry.functionToStringIntegration(),
			Sentry.linkedErrorsIntegration(),
			Sentry.dedupeIntegration(),
			Sentry.nodeContextIntegration(),
			Sentry.onUncaughtExceptionIntegration(),
			Sentry.onUnhandledRejectionIntegration(),
		],
		beforeSend: scrub,
		...(options.transport ? { transport: options.transport } : {}),
	});
	return true;
}

function activeTraceId() {
	const context = trace.getActiveSpan()?.spanContext();
	return context && trace.isSpanContextValid(context)
		? context.traceId
		: undefined;
}

export const serverErrors = {
	/** Report an unexpected error; a no-op when reporting is off. */
	capture(error: unknown, context: ServerErrorContext): string | undefined {
		if (!Sentry.isInitialized()) return undefined;
		const { source, route, digest, requestId, userId } = context;
		const tags = Object.fromEntries(
			Object.entries({
				source,
				route,
				digest,
				request_id: requestId,
				trace_id: activeTraceId(),
			}).filter(([, v]) => v !== undefined),
		);
		return Sentry.captureException(error, {
			tags,
			...(userId ? { user: { id: userId } } : {}),
		});
	},

	async flush(timeoutMs = 2_000) {
		if (Sentry.isInitialized()) await Sentry.close(timeoutMs);
	},
};
