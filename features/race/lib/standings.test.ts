import { describe, expect, it } from "vitest";
import type { RaceParticipant } from "../types";
import { focusRows, gapToLeader, ordinal, standings } from "./standings";

const racer = (
	id: string,
	position: number,
	extra: Partial<RaceParticipant> = {},
): RaceParticipant => ({
	id,
	username: id,
	displayName: id,
	avatar: "",
	place: null,
	position,
	wpm: 0,
	finished: false,
	connected: true,
	...extra,
});

describe("race standings", () => {
	it("ranks finishers by finishing order, then everyone by progress", () => {
		const rows = standings(
			[
				racer("ann", 40),
				racer("bob", 10, { finished: true, place: 2 }),
				racer("cid", 60),
				racer("dee", 0, { finished: true, place: 1 }),
			],
			{ ann: { raceId: "r", userId: "ann", position: 70, wpm: 80 } },
			100,
		);
		expect(rows.map((r) => [r.racer.id, r.rank])).toEqual([
			["dee", 1],
			["bob", 2],
			["ann", 3],
			["cid", 4],
		]);
		// Live progress beats the snapshot; finishers sit at the line.
		expect(rows[2]).toMatchObject({ position: 70, percent: 70, wpm: 80 });
		expect(rows[1].percent).toBe(100);
	});

	it("reports the gap to the leader or the lead", () => {
		const rows = standings(
			[racer("a", 50), racer("b", 35), racer("c", 20)],
			{},
			100,
		);
		expect(gapToLeader(rows, "a")).toEqual({ leading: true, chars: 15 });
		expect(gapToLeader(rows, "c")).toEqual({ leading: false, chars: 30 });
		expect(gapToLeader(rows, "zed")).toBeNull();
	});

	it("formats ordinals", () => {
		expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(ordinal)).toEqual([
			"1st",
			"2nd",
			"3rd",
			"4th",
			"11th",
			"12th",
			"13th",
			"21st",
			"22nd",
			"103rd",
		]);
	});
});

describe("focusRows", () => {
	const many = (n: number) =>
		Array.from({ length: n }, (_, i) => ({
			racer: { id: `r${i}` },
			rank: i + 1,
		})) as unknown as Parameters<typeof focusRows>[0];

	it("keeps everyone in small races", () => {
		expect(focusRows(many(6), "r5")).toHaveLength(6);
	});

	it("shows the top five and the racers around you in big races", () => {
		const ids = focusRows(many(50), "r30").map((r) => r.racer.id);
		expect(ids).toEqual(["r0", "r1", "r2", "r3", "r4", "r29", "r30", "r31"]);
	});

	it("doesn't duplicate when you're near the top", () => {
		const ids = focusRows(many(50), "r2").map((r) => r.racer.id);
		expect(ids).toEqual(["r0", "r1", "r2", "r3", "r4"]);
	});

	it("handles watchers (no racer of yours)", () => {
		expect(focusRows(many(50), undefined)).toHaveLength(5);
	});
});
