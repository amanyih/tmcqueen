/**
 * Error reports from the browser (Sentry), sent through this site
 * (/monitoring) so they aren't blocked and the CSP stays 'self'. Off unless
 * NEXT_PUBLIC_SENTRY_DSN was set at build; then the SDK loads in its own
 * chunk after the page starts, and not at all otherwise.
 *
 * Also remembers the last error's reference (report id, Next.js digest or
 * hudson request id), which the error page shows and a bug report attaches.
 */
import type { BrowserOptions } from "@sentry/browser";
import { ApiError } from "@/types/api-error";
import { scrub } from "./scrub";

type SentryBrowser = typeof import("@sentry/browser");

export type ClientErrorContext = {
	/** Where it happened: page, app, query, mutation... */
	source: string;
	/** Set when the server already reported it (render errors). */
	digest?: string;
};

/** How long a reference is worth attaching to a bug report. */
const RECENT_MS = 10 * 60_000;

export function createReporter(options: {
	dsn: string | undefined;
	release?: string;
	environment?: string;
	load?: () => Promise<SentryBrowser>;
	transport?: BrowserOptions["transport"];
}) {
	const load = options.load ?? (() => import("@sentry/browser"));
	let sentry: Promise<SentryBrowser | null> | undefined;
	let last: { reference: string; at: number } | undefined;

	function start() {
		if (!options.dsn) return Promise.resolve(null);
		sentry ??= load()
			.then((Sentry) => {
				Sentry.init({
					dsn: options.dsn,
					tunnel: "/monitoring",
					release: options.release,
					environment: options.environment,
					// Collect nothing about people or requests automatically.
					dataCollection: {
						userInfo: false,
						cookies: false,
						httpHeaders: false,
						httpBodies: [],
						urlQueryParams: false,
					},
					// Errors only: no breadcrumbs, no performance, no replays.
					defaultIntegrations: false,
					integrations: [
						Sentry.eventFiltersIntegration(),
						Sentry.functionToStringIntegration(),
						Sentry.browserApiErrorsIntegration(),
						Sentry.globalHandlersIntegration(),
						Sentry.linkedErrorsIntegration(),
						Sentry.dedupeIntegration(),
						Sentry.httpContextIntegration(),
					],
					beforeSend: scrub,
					...(options.transport ? { transport: options.transport } : {}),
				});
				return Sentry;
			})
			// A blocked or failed download must never break the page.
			.catch(() => null);
		return sentry;
	}

	return {
		/** Starts catching uncaught errors (when reporting is on). */
		start,

		/**
		 * Report an error and return the reference to show for it. Errors
		 * that came from the server (with a digest) were reported there.
		 */
		async report(
			error: unknown,
			context: ClientErrorContext,
		): Promise<string | undefined> {
			const requestId = error instanceof ApiError ? error.requestId : undefined;
			let reference = context.digest;
			if (!reference) {
				const Sentry = await start();
				reference =
					Sentry?.captureException(error, {
						tags: Object.fromEntries(
							Object.entries({
								source: context.source,
								request_id: requestId,
							}).filter(([, v]) => v !== undefined),
						),
					}) ?? requestId;
			}
			if (reference) last = { reference, at: Date.now() };
			return reference;
		},

		/** The last error's reference, if it happened recently. */
		recentReference(now = Date.now()) {
			return last && now - last.at < RECENT_MS ? last.reference : undefined;
		},
	};
}

export const errorReporter = createReporter({
	dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
	release: process.env.NEXT_PUBLIC_RELEASE,
	environment: process.env.NEXT_PUBLIC_DEPLOYMENT_ENVIRONMENT,
});

/** An error worth reporting: not a 4xx answer, not the network going away. */
export function isUnexpected(error: unknown) {
	if (!(error instanceof ApiError)) return true;
	return error.statusCode >= 500 && error.data !== undefined;
}
