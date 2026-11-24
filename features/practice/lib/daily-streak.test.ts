import { describe, expect, it } from "vitest";
import { streakOf } from "./daily-streak";

describe("streakOf", () => {
	it("matches the server's rules", () => {
		expect(
			streakOf(["2026-11-22", "2026-11-23", "2026-11-24"], "2026-11-24"),
		).toEqual({ current: 3, best: 3, playedToday: true });
		expect(streakOf(["2026-11-22", "2026-11-23"], "2026-11-24")).toEqual({
			current: 2,
			best: 2,
			playedToday: false,
		});
		expect(streakOf(["2026-11-20"], "2026-11-24")).toEqual({
			current: 0,
			best: 1,
			playedToday: false,
		});
	});
});
