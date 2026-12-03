import { afterEach, describe, expect, it, vi } from "vitest";

const execute = vi.fn();
vi.mock("@/lib/db", () => ({ db: { execute } }));

const { GET } = await import("./route");
const get = (query = "") =>
	GET(new Request(`http://localhost/api/health${query}`));

describe("GET /api/health", () => {
	afterEach(() => execute.mockReset());

	it("answers live without the database", async () => {
		const res = await get();
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ status: "ok" });
		expect(res.headers.get("cache-control")).toBe("no-store");
		expect(execute).not.toHaveBeenCalled();
	});

	it("checks the database when asked if it's ready", async () => {
		execute.mockResolvedValue({ rows: [{ "?column?": 1 }] });
		const res = await get("?ready=1");
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({
			status: "ok",
			checks: { database: "ok" },
		});
		expect(execute).toHaveBeenCalledTimes(1);
	});

	it("is 503 while the database is down", async () => {
		execute.mockRejectedValue(new Error("ECONNREFUSED"));
		const res = await get("?ready=1");
		expect(res.status).toBe(503);
		expect(await res.json()).toEqual({
			status: "failing",
			checks: { database: "failing" },
		});
	});
});
