import { describe, expect, it, vi } from "vitest";
import { health } from "./health";

describe("health", () => {
	it("is live without touching the database", async () => {
		const ping = vi.fn();
		expect(await health(false, ping)).toEqual({
			status: 200,
			body: { status: "ok" },
		});
		expect(ping).not.toHaveBeenCalled();
	});

	it("is ready when the database answers", async () => {
		expect(await health(true, async () => 1)).toEqual({
			status: 200,
			body: { status: "ok", checks: { database: "ok" } },
		});
	});

	it("is not ready when the database fails, without saying why", async () => {
		const result = await health(true, async () => {
			throw new Error("password authentication failed for user tmcq");
		});
		expect(result).toEqual({
			status: 503,
			body: { status: "failing", checks: { database: "failing" } },
		});
	});

	it("is not ready when the database hangs", async () => {
		const result = await health(true, () => new Promise(() => {}), 20);
		expect(result.status).toBe(503);
	});
});
