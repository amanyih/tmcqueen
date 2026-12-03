/**
 * Forwards the browser's error reports to Sentry (the /monitoring route):
 * first-party, so ad blockers and the CSP allow it, and visitors' IP
 * addresses aren't passed on. Only envelopes for this site's own DSN are
 * forwarded, so it can't be used to reach anything else.
 */

const MAX_BYTES = 512 * 1024;

export type SentryProject = { host: string; projectId: string };

/** Where a DSN's events go, or null if it isn't a DSN. */
export function sentryProject(dsn: string | undefined): SentryProject | null {
	if (!dsn) return null;
	try {
		const url = new URL(dsn);
		const projectId = url.pathname.replace(/^\/+|\/+$/g, "");
		if (url.protocol !== "https:" && url.protocol !== "http:") return null;
		if (!url.username || !/^\d+$/.test(projectId)) return null;
		return { host: `${url.protocol}//${url.host}`, projectId };
	} catch {
		return null;
	}
}

/** The upstream status (or ours: 404 when off, 400 bad, 413 too big). */
export async function forwardEnvelope(
	body: string,
	dsn: string | undefined,
	send: typeof fetch = fetch,
): Promise<number> {
	const project = sentryProject(dsn);
	if (!project) return 404;
	if (new TextEncoder().encode(body).length > MAX_BYTES) return 413;
	let header: { dsn?: unknown };
	try {
		header = JSON.parse(body.slice(0, body.indexOf("\n")));
	} catch {
		return 400;
	}
	const target = sentryProject(
		typeof header.dsn === "string" ? header.dsn : undefined,
	);
	if (target?.host !== project.host || target.projectId !== project.projectId) {
		return 400;
	}
	try {
		const res = await send(
			`${project.host}/api/${project.projectId}/envelope/`,
			{
				method: "POST",
				headers: { "Content-Type": "application/x-sentry-envelope" },
				body,
			},
		);
		return res.status;
	} catch {
		return 502;
	}
}
