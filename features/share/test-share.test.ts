import { describe, expect, it } from "vitest";
import {
	decodeSharedTest,
	downsample,
	encodeSharedTest,
	SERIES_POINTS,
	type SharedTest,
} from "./test-share";

const full: SharedTest = {
	wpm: 92.4,
	accuracy: 97.2,
	raw: 101,
	consistency: 81,
	mode: "time",
	subMode: 30,
	language: "english",
	punctuation: true,
	numbers: false,
	name: "Amanuel",
	burst: 140,
	seconds: 30,
	chars: { correct: 230, incorrect: 3, fixed: 7 },
	series: Array.from({ length: 30 }, (_, i) => 60 + i),
	weakKeys: ["q", "z", " ", "x"],
	best: true,
};

describe("shared test links", () => {
	it("round-trips everything on the card", () => {
		const back = decodeSharedTest(new URLSearchParams(encodeSharedTest(full)));
		expect(back).toMatchObject({
			wpm: 92,
			accuracy: 97,
			burst: 140,
			seconds: 30,
			chars: { correct: 230, incorrect: 3, fixed: 7 },
			weakKeys: ["q", "z", "x"],
			best: true,
			name: "Amanuel",
		});
		expect(back.series).toHaveLength(30);
	});

	it("keeps old links working and clamps junk", () => {
		const back = decodeSharedTest(
			new URLSearchParams("wpm=9999&acc=-5&m=time&s=30&l=english&sp=1"),
		);
		expect(back.wpm).toBe(400);
		expect(back.accuracy).toBe(0);
		expect(back.series).toBeUndefined();
		expect(back.chars).toBeUndefined();
		expect(back.best).toBe(false);
	});

	it("downsamples long tests to a short series", () => {
		const long = Array.from({ length: 600 }, (_, i) => i % 100);
		expect(downsample(long)).toHaveLength(SERIES_POINTS);
		expect(downsample([1.4, 2.6])).toEqual([1, 3]);
	});
});
