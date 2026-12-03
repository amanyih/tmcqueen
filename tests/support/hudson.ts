import type { Page, Request, Route } from "@playwright/test";

/** Where the site talks to hudson (NEXT_PUBLIC_BACKEND_URL). */
export const HUDSON_URL = process.env.HUDSON_URL ?? "http://localhost:5000/api";
const HUDSON = new URL(HUDSON_URL);

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** What a handler sees of a request the page sent. */
export type HudsonRequest = {
	method: Method;
	/** Path below the API prefix, e.g. "/race/abc". */
	path: string;
	query: URLSearchParams;
	/** Path parameters, e.g. { id } for "/race/:id". */
	params: Record<string, string>;
	// biome-ignore lint/suspicious/noExplicitAny: request bodies are whatever the page sent
	body: any;
	headers: Record<string, string>;
};

/** A full reply; anything else a handler returns is the `data` of a 200. */
export class Reply {
	constructor(
		readonly status: number,
		readonly body: unknown,
		readonly delayMs = 0,
	) {}
}

/** hudson's success envelope around `data`. */
export const ok = (data: unknown, status = 200) =>
	new Reply(status, { success: true, statusCode: status, data });

/** hudson's error envelope. */
export const fail = (status: number, message: string | string[] = "Failed") =>
	new Reply(status, {
		success: false,
		statusCode: status,
		timestamp: new Date().toISOString(),
		message,
	});

/** Holds a reply back (to see loading states or race two requests). */
export const delayed = (reply: unknown, ms: number) => {
	const r = reply instanceof Reply ? reply : ok(reply);
	return new Reply(r.status, r.body, ms);
};

/** A fixed reply (data or a `Reply`), or a function building one per request. */
export type Handler =
	| ((request: HudsonRequest) => unknown)
	| Reply
	| Record<string, unknown>
	| unknown[]
	| string
	| number
	| boolean
	| null;

type Entry = {
	method: Method;
	pattern: string;
	match: (path: string) => Record<string, string> | null;
	handler: Handler;
	once: boolean;
};

function compile(pattern: string) {
	const names: string[] = [];
	const source = pattern
		.split("/")
		.map((part) => {
			if (part.startsWith(":")) {
				names.push(part.slice(1));
				return "([^/]+)";
			}
			return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		})
		.join("/");
	const regex = new RegExp(`^${source}/?$`);
	return (path: string) => {
		const m = regex.exec(path);
		if (!m) return null;
		return Object.fromEntries(
			names.map((name, i) => [name, decodeURIComponent(m[i + 1])]),
		);
	};
}

/**
 * Stands in for hudson's REST API. Every request the page makes is answered
 * from a registered handler (latest registration wins) and recorded, so tests
 * can assert what was sent. A request nothing handles is answered 501 and
 * reported when the test ends: new API calls must be mocked on purpose.
 */
export class Hudson {
	/**
	 * Server-side state the default handlers read and write (e.g. `me`), so a
	 * change the page saves is what it reads back. Tests may edit it directly.
	 */
	// biome-ignore lint/suspicious/noExplicitAny: shaped by installDefaults
	state: Record<string, any> = {};
	private entries: Entry[] = [];
	readonly requests: HudsonRequest[] = [];
	readonly unhandled: string[] = [];
	private waiters: {
		wanted: (r: HudsonRequest) => boolean;
		resolve: (r: HudsonRequest) => void;
	}[] = [];

	/** Answer `method path` (":name" segments match anything). */
	on(method: Method, pattern: string, handler: Handler, once = false) {
		this.entries.unshift({
			method,
			pattern,
			match: compile(pattern),
			handler,
			once,
		});
		return this;
	}

	get(pattern: string, handler: Handler) {
		return this.on("GET", pattern, handler);
	}
	post(pattern: string, handler: Handler) {
		return this.on("POST", pattern, handler);
	}
	put(pattern: string, handler: Handler) {
		return this.on("PUT", pattern, handler);
	}
	patch(pattern: string, handler: Handler) {
		return this.on("PATCH", pattern, handler);
	}
	delete(pattern: string, handler: Handler) {
		return this.on("DELETE", pattern, handler);
	}

	/** Requests already sent to `method pattern`. */
	calls(method: Method, pattern: string) {
		const match = compile(pattern);
		return this.requests.filter((r) => r.method === method && match(r.path));
	}

	/**
	 * The next request to `method pattern` (matching `where`, if given). With
	 * `past`, one already sent counts too.
	 */
	next(
		method: Method,
		pattern: string,
		{
			past = false,
			where = () => true,
		}: { past?: boolean; where?: (r: HudsonRequest) => boolean } = {},
	) {
		const match = compile(pattern);
		const wanted = (r: HudsonRequest) =>
			r.method === method && !!match(r.path) && where(r);
		if (past) {
			const seen = this.requests.find(wanted);
			if (seen) return Promise.resolve(seen);
		}
		return new Promise<HudsonRequest>((resolve) =>
			this.waiters.push({ wanted, resolve }),
		);
	}

	async install(page: Page) {
		await page.route(
			(url) =>
				url.origin === HUDSON.origin && !url.pathname.startsWith("/socket.io"),
			(route) => this.handle(route),
		);
	}

	private async handle(route: Route) {
		const request = route.request();
		const cors = corsHeaders(request);
		if (request.method() === "OPTIONS") {
			return route.fulfill({ status: 204, headers: cors });
		}
		const url = new URL(request.url());
		const path = url.pathname.startsWith(HUDSON.pathname)
			? url.pathname.slice(HUDSON.pathname.replace(/\/$/, "").length)
			: url.pathname;
		const method = request.method() as Method;
		let body: unknown = null;
		try {
			body = request.postDataJSON();
		} catch {
			body = request.postData();
		}
		const recorded: HudsonRequest = {
			method,
			path,
			query: url.searchParams,
			params: {},
			body,
			headers: request.headers(),
		};
		this.requests.push(recorded);

		const entry = this.entries.find(
			(e) => e.method === method && e.match(path),
		);
		recorded.params = entry?.match(path) ?? {};
		for (const w of this.waiters.filter((w) => w.wanted(recorded))) {
			this.waiters.splice(this.waiters.indexOf(w), 1);
			w.resolve(recorded);
		}
		if (!entry) {
			this.unhandled.push(`${method} ${path}${url.search}`);
			return route.fulfill({
				status: 501,
				headers: cors,
				json: fail(501, `Not mocked: ${method} ${path}`).body,
			});
		}
		if (entry.once) this.entries.splice(this.entries.indexOf(entry), 1);

		let result: unknown;
		try {
			result =
				typeof entry.handler === "function"
					? await entry.handler(recorded)
					: entry.handler instanceof Reply || entry.handler === null
						? entry.handler
						: structuredClone(entry.handler);
		} catch (error) {
			result = fail(500, String(error));
		}
		const reply = result instanceof Reply ? result : ok(result);
		if (reply.delayMs) await new Promise((r) => setTimeout(r, reply.delayMs));
		await route
			.fulfill({ status: reply.status, headers: cors, json: reply.body })
			// The page may have navigated away while the reply was delayed.
			.catch(() => undefined);
	}
}

/** As hudson answers: requested headers allowed, its request id echoed. */
function corsHeaders(request: Request) {
	const headers = request.headers();
	return {
		"access-control-allow-origin": headers.origin ?? "*",
		"access-control-allow-credentials": "true",
		"access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
		"access-control-allow-headers":
			headers["access-control-request-headers"] ?? "authorization,content-type",
		"access-control-expose-headers": "x-request-id",
		...(headers["x-request-id"]
			? { "x-request-id": headers["x-request-id"] }
			: {}),
	};
}
