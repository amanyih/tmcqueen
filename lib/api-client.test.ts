import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";
import { ApiError } from "@/types/api-error";

/**
 * The client against a real HTTP server standing in for hudson, so headers,
 * envelopes and status codes go through axios as they do in the browser.
 */
type Seen = {
	method: string;
	url: string;
	auth?: string;
	requestId?: string;
	body: string;
};
let server: Server;
let seen: Seen[] = [];
let reply: (
	req: IncomingMessage,
	body: string,
) => {
	status: number;
	json: unknown;
};

const read = (req: IncomingMessage) =>
	new Promise<string>((resolve) => {
		let body = "";
		req.on("data", (c) => {
			body += c;
		});
		req.on("end", () => resolve(body));
	});

let client: typeof import("./api-client");
let tokens: string[];
const tokenFetch = vi.fn(async () => {
	const token = tokens.shift();
	return token
		? new Response(JSON.stringify({ token }), { status: 200 })
		: new Response("{}", { status: 401 });
});

beforeAll(async () => {
	server = createServer(async (req, res) => {
		const body = await read(req);
		seen.push({
			method: req.method ?? "",
			url: req.url ?? "",
			auth: req.headers.authorization,
			requestId: req.headers["x-request-id"] as string | undefined,
			body,
		});
		const { status, json } = reply(req, body);
		// Like hudson: the id is echoed back.
		res.writeHead(status, {
			"content-type": "application/json",
			"x-request-id": req.headers["x-request-id"] ?? "server-made",
		});
		res.end(JSON.stringify(json));
	});
	await new Promise<void>((resolve) => server.listen(0, resolve));
	const { port } = server.address() as AddressInfo;
	vi.stubEnv("NEXT_PUBLIC_BACKEND_URL", `http://127.0.0.1:${port}/api`);
	// The token cache only runs in a browser.
	vi.stubGlobal("window", globalThis);
	vi.stubGlobal("fetch", tokenFetch);
	client = await import("./api-client");
});

afterAll(() => {
	server.close();
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
});

beforeEach(() => {
	seen = [];
	tokens = ["token-1", "token-2", "token-3"];
	tokenFetch.mockClear();
	client.clearApiToken();
	reply = () => ({
		status: 200,
		json: { success: true, statusCode: 200, data: { ok: 1 } },
	});
});

afterEach(() => vi.useRealTimers());

describe("api client", () => {
	it("unwraps hudson's envelope", async () => {
		await expect(client.get("/thing")).resolves.toEqual({ ok: 1 });
		expect(seen[0]).toMatchObject({ method: "GET", url: "/api/thing" });
	});

	it("passes through a body that isn't an envelope", async () => {
		reply = () => ({ status: 200, json: [1, 2, 3] });
		await expect(client.get("/list")).resolves.toEqual([1, 2, 3]);
	});

	it("sends JSON bodies for post, put and patch, and deletes", async () => {
		await client.post("/a", { x: 1 });
		await client.put("/b", { y: 2 });
		await client.patch("/c", { z: 3 });
		await client.del("/d");
		expect(seen.map((s) => [s.method, s.url, s.body])).toEqual([
			["POST", "/api/a", '{"x":1}'],
			["PUT", "/api/b", '{"y":2}'],
			["PATCH", "/api/c", '{"z":3}'],
			["DELETE", "/api/d", ""],
		]);
	});

	it("returns the raw response when asked", async () => {
		const raw = await client.post("/a", {}, undefined, true);
		expect(raw.status).toBe(200);
		expect(raw.data).toEqual({
			success: true,
			statusCode: 200,
			data: { ok: 1 },
		});
	});

	it("signs requests with a short-lived token, fetched once and reused", async () => {
		await client.get("/one");
		await client.get("/two");
		expect(seen.map((s) => s.auth)).toEqual([
			"Bearer token-1",
			"Bearer token-1",
		]);
		expect(tokenFetch).toHaveBeenCalledTimes(1);
		expect(tokenFetch).toHaveBeenCalledWith("/api/auth/token", {
			credentials: "include",
		});
	});

	it("fetches a new token when the cached one is about to expire", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		await client.get("/one");
		vi.setSystemTime(Date.now() + 4 * 60 * 1000 - 5_000);
		await client.get("/two");
		expect(seen.map((s) => s.auth)).toEqual([
			"Bearer token-1",
			"Bearer token-2",
		]);
	});

	it("sends no token when signed out", async () => {
		tokens = [];
		await client.get("/public");
		expect(seen[0].auth).toBeUndefined();
	});

	it("retries once with a fresh token when the cached one is refused", async () => {
		reply = (req) =>
			req.headers.authorization === "Bearer token-1"
				? { status: 401, json: { statusCode: 401, message: "expired" } }
				: { status: 200, json: { success: true, statusCode: 200, data: "ok" } };
		await client.get("/warm"); // caches token-1 (refused) → retried with token-2
		expect(seen.map((s) => s.auth)).toEqual([
			"Bearer token-1",
			"Bearer token-2",
		]);
	});

	it("doesn't retry forever", async () => {
		reply = () => ({
			status: 401,
			json: { statusCode: 401, message: "Invalid or expired token" },
		});
		await expect(client.get("/private")).rejects.toMatchObject({
			statusCode: 401,
			message: "Invalid or expired token",
		});
		expect(seen).toHaveLength(2);
	});

	it("turns failures into ApiErrors with hudson's message and code", async () => {
		reply = () => ({
			status: 429,
			json: { success: false, statusCode: 429, message: "Slow down" },
		});
		const error = (await client
			.post("/result", {})
			.catch((e) => e)) as ApiError;
		expect(error).toBeInstanceOf(ApiError);
		expect(error).toMatchObject({ statusCode: 429, message: "Slow down" });
		expect(error.data).toMatchObject({ message: "Slow down" });
	});

	it("falls back to the HTTP status when the body says nothing", async () => {
		reply = () => ({ status: 503, json: {} });
		await expect(client.get("/down")).rejects.toMatchObject({
			statusCode: 503,
		});
	});

	it("reports an unreachable server as an ApiError", async () => {
		vi.stubEnv("NEXT_PUBLIC_BACKEND_URL", "http://127.0.0.1:1/api");
		vi.resetModules();
		const offline = await import("./api-client");
		const error = (await offline.get("/x").catch((e) => e)) as ApiError;
		// A fresh module graph has its own ApiError class.
		expect(error.name).toBe("ApiError");
		expect(error).toMatchObject({
			statusCode: 500,
			message: expect.stringContaining("ECONNREFUSED"),
		});
		// No answer, no data: not something to report as hudson's fault.
		expect(error.data).toBeUndefined();
		// The id it was sent with, to match a proxy's logs.
		expect(error.requestId).toMatch(/^[0-9a-f-]{32,36}$/);
	});

	describe("request ids", () => {
		it("gives every call its own id", async () => {
			await client.get("/a");
			await client.post("/b", {});
			const [a, b] = seen.map((s) => s.requestId);
			expect(a).toMatch(/^[0-9a-f-]{36}$/);
			expect(b).toMatch(/^[0-9a-f-]{36}$/);
			expect(a).not.toBe(b);
		});

		it("keeps an id the caller chose", async () => {
			await client.get("/a", { headers: { "x-request-id": "mine-1" } });
			expect(seen[0].requestId).toBe("mine-1");
		});

		it("puts the id on errors, as hudson echoed it", async () => {
			reply = () => ({ status: 500, json: { message: "Boom" } });
			const error = (await client.get("/x").catch((e) => e)) as ApiError;
			expect(error.requestId).toBe(seen[0].requestId);
		});

		it("makes ids without randomUUID (plain-http origins)", () => {
			vi.stubGlobal("crypto", {});
			try {
				const ids = new Set(
					Array.from({ length: 20 }, () => client.newRequestId()),
				);
				expect(ids.size).toBe(20);
				for (const id of ids) expect(id).toMatch(/^[0-9a-f]{32}$/);
			} finally {
				vi.unstubAllGlobals();
				vi.stubGlobal("window", globalThis);
				vi.stubGlobal("fetch", tokenFetch);
			}
		});
	});
});
