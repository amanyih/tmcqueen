import { describe, expect, it } from "vitest";
import {
	type SharedResult,
	sharedDailyFrom,
	sharedTestFrom,
	weakKeys,
} from "./shared-result";
import {
	downsample,
	SERIES_POINTS,
	sameTestHref,
	sharedTestLabel,
} from "./test-share";

const result: SharedResult = {
	id: "00000000-0000-4000-8000-000000000000",
	kind: "free",
	wpm: 92.4,
	rawWpm: 101.2,
	accuracy: 97.2,
	consistency: 81.4,
	burst: 140.2,
	duration: 30_000,
	mode: "TIME",
	submode: 30,
	testLanguage: "english",
	punctuation: true,
	numbers: false,
	charactersTotal: 240,
	charStats: { correct: 230, incorrect: 3, corrected: 7, keystrokes: 240 },
	wpmSeries: Array.from({ length: 30 }, (_, i) => 60 + i),
	rawSeries: [],
	errorSeries: [],
	keySpacing: [],
	keyStats: {
		q: [4, 2, 0, 0],
		z: [2, 1, 0, 0],
		e: [40, 1, 0, 0],
		a: [30, 0, 0, 0],
		" ": [50, 9, 0, 0],
	},
	bigramStats: null,
	createdAt: "2026-11-23T10:00:00Z",
	best: true,
	daily: null,
	by: { displayName: "Amanuel", username: "amanuel", avatar: "", guest: false },
};

describe("practice share cards", () => {
	it("are drawn from the saved result", () => {
		expect(sharedTestFrom(result)).toMatchObject({
			wpm: 92,
			accuracy: 97,
			raw: 101,
			consistency: 81,
			burst: 140,
			seconds: 30,
			chars: { correct: 230, incorrect: 3, fixed: 7 },
			best: true,
			name: "Amanuel",
			mode: "time",
		});
	});

	it("list the worst keys that were actually missed (no space)", () => {
		expect(weakKeys(result)).toEqual(["q", "z", "e"]);
	});

	it("label the test and link to the same one", () => {
		const t = sharedTestFrom(result);
		expect(sharedTestLabel(t)).toBe("30 seconds · English · punctuation");
		expect(sameTestHref(t)).toBe(
			"/typing/practice?mode=time&subMode=30&language=english&punctuation=true",
		);
	});

	it("downsample long tests to a short speed line", () => {
		const long = Array.from({ length: 600 }, (_, i) => i % 100);
		expect(downsample(long)).toHaveLength(SERIES_POINTS);
		expect(downsample([1.4, 2.6])).toEqual([1, 3]);
	});
});

describe("sharedDailyFrom", () => {
	it("is null for ordinary results", () => {
		expect(sharedDailyFrom(result)).toBeNull();
	});

	it("names the day, place and streak of a daily run", () => {
		const daily = sharedDailyFrom({
			...result,
			kind: "daily",
			daily: {
				date: "2026-11-24",
				language: "english",
				counted: true,
				rank: 3,
				entrants: 41,
				streak: 5,
			},
		});
		expect(daily).toMatchObject({
			month: "Nov",
			day: "24",
			weekday: "Tuesday",
			language: "English",
			rank: 3,
			entrants: 41,
			streak: 5,
		});
	});
});
