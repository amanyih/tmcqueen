import { describe, expect, it } from "vitest";
import {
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
		expect(parse("mode=bogus&subMode=7&language=klingon")).toEqual(
			practiceDefaults,
		);
	});

	it("rejects sub-modes that belong to the other mode", () => {
		expect(parse("mode=words&subMode=30").subMode).toBe(25);
		expect(parse("subMode=50").subMode).toBe(30);
		expect(parse("mode=words&subMode=100").subMode).toBe(100);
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
});
