import { afterEach, describe, expect, it, vi } from "vitest";
import { resultDetail } from "@/tests/fixtures/practice";
import {
	fetchSharedResult,
	type SharedResult,
	sharedDailyFrom,
	sharedTestFrom,
	weakKeys,
} from "./shared-result";

const ID = "e0000000-0000-4000-8000-000000000001";

const shared = (over: Partial<SharedResult> = {}): SharedResult => ({
	...resultDetail(),
	best: true,
	daily: null,
	by: {
		displayName: "Ada Lovelace",
		username: "ada_lovelace",
		avatar: "",
		guest: false,
	},
	...over,
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

describe("fetchSharedResult", () => {
	it("asks hudson's public endpoint and unwraps the result", async () => {
		vi.stubEnv("HUDSON_INTERNAL_URL", "http://hudson:5000/api/");
		const fetch = vi.fn(
			async () => new Response(JSON.stringify({ data: shared() })),
		);
		vi.stubGlobal("fetch", fetch);
		const result = await fetchSharedResult(ID);
		expect(result?.by.username).toBe("ada_lovelace");
		expect(fetch).toHaveBeenCalledWith(
			`http://hudson:5000/api/result/${ID}/public`,
			{ cache: "no-store" },
		);
	});

	it("never fetches for an id that isn't a uuid", async () => {
		const fetch = vi.fn();
		vi.stubGlobal("fetch", fetch);
		expect(await fetchSharedResult("../../user/me")).toBeNull();
		expect(await fetchSharedResult("123")).toBeNull();
		expect(fetch).not.toHaveBeenCalled();
	});

	it("is null when the result isn't shared or hudson is down", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => new Response("{}", { status: 404 })),
		);
		expect(await fetchSharedResult(ID)).toBeNull();
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => {
				throw new Error("ECONNREFUSED");
			}),
		);
		expect(await fetchSharedResult(ID)).toBeNull();
	});
});

describe("weakKeys", () => {
	it("lists missed keys, worst miss rate first, ties by misses", () => {
		const r = resultDetail({
			keyStats: {
				e: [60, 1, 0, 0],
				q: [4, 2, 0, 0],
				z: [2, 1, 0, 0],
				t: [40, 0, 0, 0],
				" ": [50, 9, 0, 0],
			},
		});
		expect(weakKeys(r)).toEqual(["q", "z", "e"]);
		expect(weakKeys(r, 1)).toEqual(["q"]);
	});

	it("is empty without key stats", () => {
		expect(weakKeys(resultDetail({ keyStats: null }))).toEqual([]);
	});
});

describe("sharedTestFrom", () => {
	it("builds the card from the saved numbers", () => {
		expect(sharedTestFrom(shared())).toEqual({
			wpm: 92,
			accuracy: 97,
			raw: 96,
			consistency: 81,
			mode: "time",
			subMode: 30,
			language: "english",
			punctuation: false,
			numbers: false,
			name: "Ada Lovelace",
			burst: 128,
			seconds: 30,
			chars: { correct: 230, incorrect: 2, fixed: 6 },
			series: [70, 82, 88, 90, 91, 92, 92, 93, 92, 92],
			weakKeys: ["q", "e"],
			best: true,
		});
	});

	it("leaves out what a short or old result doesn't have", () => {
		const card = sharedTestFrom(
			shared({
				mode: "WORDS",
				consistency: 0,
				burst: 0,
				duration: 0,
				charStats: null,
				wpmSeries: [80],
			}),
		);
		expect(card).toMatchObject({ mode: "words" });
		expect(card.consistency).toBeUndefined();
		expect(card.burst).toBeUndefined();
		expect(card.seconds).toBeUndefined();
		expect(card.chars).toBeUndefined();
		expect(card.series).toBeUndefined();
	});
});

describe("sharedDailyFrom", () => {
	it("is null for an ordinary test", () => {
		expect(sharedDailyFrom(shared())).toBeNull();
	});

	it("dates the daily in UTC and carries its place and streak", () => {
		expect(
			sharedDailyFrom(
				shared({
					daily: {
						date: "2026-12-01",
						language: "spanish",
						counted: true,
						rank: 3,
						entrants: 40,
						streak: 6,
					},
				}),
			),
		).toEqual({
			month: "Dec",
			day: "1",
			weekday: "Tuesday",
			language: "Spanish",
			wpm: 92,
			accuracy: 97,
			rank: 3,
			entrants: 40,
			counted: true,
			streak: 6,
			name: "Ada Lovelace",
		});
	});
});
