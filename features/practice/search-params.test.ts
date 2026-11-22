import { describe, expect, it } from "vitest";
import {
	formatLength,
	mergePracticeParams,
	parsePracticeParams,
	practiceDefaults,
	serializePracticeParams,
} from "./search-params";

const update = (
	current: Parameters<typeof mergePracticeParams>[0],
	change: Parameters<typeof mergePracticeParams>[1],
) => serializePracticeParams(mergePracticeParams(current, change));

const parse = (query: string) =>
	parsePracticeParams(new URLSearchParams(query));

describe("practice params", () => {
	it("falls back to defaults for missing or invalid values", () => {
		expect(parse("")).toEqual(practiceDefaults);
		expect(parse("mode=bogus&subMode=2&language=klingon")).toEqual(
			practiceDefaults,
		);
	});

	it("accepts custom lengths within each mode's range", () => {
		expect(parse("subMode=3600").subMode).toBe(3600);
		expect(parse("subMode=3601").subMode).toBe(30);
		expect(parse("mode=words&subMode=1000").subMode).toBe(1000);
		expect(parse("mode=words&subMode=1500").subMode).toBe(25);
		expect(parse("subMode=4.5").subMode).toBe(30);
	});

	it("formats lengths for people", () => {
		expect(formatLength("time", 30)).toBe("30 seconds");
		expect(formatLength("time", 60)).toBe("1 minute");
		expect(formatLength("time", 3600)).toBe("60 minutes");
		expect(formatLength("time", 150)).toBe("2m 30s");
		expect(formatLength("words", 250)).toBe("250 words");
	});

	it("applies several changes in one update", () => {
		const query = update(practiceDefaults, {
			punctuation: true,
			numbers: true,
		});
		expect(parse(query)).toMatchObject({ punctuation: true, numbers: true });
	});

	it("switching mode resets the sub-mode to that mode's default", () => {
		const current = parse("subMode=60");
		expect(update(current, { mode: "words" })).toBe("mode=words");
		expect(update(current, { mode: "words", subMode: 100 })).toBe(
			"mode=words&subMode=100",
		);
	});

	it("omits defaults from the URL", () => {
		expect(update(parse("subMode=60"), { subMode: 30 })).toBe("");
		expect(update(practiceDefaults, { language: "amharic" })).toBe(
			"language=amharic",
		);
	});
});

describe("successive updates", () => {
	it("compose when applied to the merged result", () => {
		const a = mergePracticeParams(practiceDefaults, { punctuation: true });
		const b = mergePracticeParams(a, { numbers: true });
		expect(serializePracticeParams(b)).toBe("punctuation=true&numbers=true");
	});

	it("parses practice kinds, drills and passages", () => {
		const parsed = parsePracticeParams(
			new URLSearchParams("kind=drill&drill=keys&keys=QqZ!x&passage=long"),
		);
		expect(parsed).toMatchObject({
			kind: "drill",
			drill: "keys",
			keys: "qzx",
			passage: "long",
		});
		expect(serializePracticeParams(parsed)).toBe(
			"kind=drill&drill=keys&keys=qzx",
		);
		expect(
			parsePracticeParams(new URLSearchParams("kind=nope&drill=nope")),
		).toMatchObject({ kind: "smart", drill: "weak" });
		expect(
			serializePracticeParams({
				...practiceDefaults,
				kind: "text",
				passage: "short",
			}),
		).toBe("kind=text&passage=short");
	});
});
