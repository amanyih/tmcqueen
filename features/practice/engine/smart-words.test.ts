import { describe, expect, it } from "vitest";
import {
	beta,
	buildModel,
	cleanStats,
	emptyModel,
	focusOf,
	smartWords,
	weaknessScores,
	wordScore,
} from "./smart-words";

/** A repeatable stand-in for Math.random (Park–Miller). */
function seeded(seed = 1) {
	// Small seeds start with tiny values; mix them first.
	let s = (seed * 48271 + 12345) % 2147483647;
	return () => {
		s = (s * 16807) % 2147483647;
		return (s - 1) / 2147483646;
	};
}

/** [attempts, misses, latencySum, latencyCount] */
const typical = (n = 200): [number, number, number, number] => [
	n,
	2,
	n * 150,
	n - 2,
];

describe("cleanStats", () => {
	it("merges upper and lower case", () => {
		expect(cleanStats({ a: [10, 1, 900, 9], A: [5, 0, 500, 5] })).toEqual({
			a: [15, 1, 1400, 14],
		});
	});

	it("clamps impossible counts from a damaged store", () => {
		expect(
			cleanStats({
				a: [10, 50, 1000, 50],
				b: [-3, 0, 0, 0],
				c: ["x", 1, 1, 1],
				// biome-ignore lint/suspicious/noExplicitAny: damaged input on purpose
				d: "broken" as any,
			} as never),
		).toEqual({ a: [10, 10, 0, 0] });
	});

	it("treats a missing map as empty", () => {
		expect(cleanStats(null as never)).toEqual({});
	});
});

describe("weaknessScores", () => {
	it("scores a key with more misses and slower presses as weaker", () => {
		const scores = weaknessScores({
			a: typical(),
			b: typical(),
			c: typical(),
			q: [200, 40, 160 * 300, 160],
		});
		expect(scores.get("a")?.score).toBeCloseTo(1, 1);
		expect(scores.get("q")?.score).toBeGreaterThan(3);
	});

	it("pulls rarely seen keys toward average", () => {
		const scores = weaknessScores({
			a: typical(),
			b: typical(),
			few: [2, 2, 0, 0],
			many: [200, 200, 0, 0],
		});
		const few = scores.get("few")?.score ?? 0;
		const many = scores.get("many")?.score ?? 0;
		expect(few).toBeLessThan(many);
		expect(few).toBeGreaterThan(1);
	});

	it("skips entries below the minimum attempts", () => {
		expect(weaknessScores({ th: [2, 1, 0, 0] }, 3).size).toBe(0);
	});
});

describe("buildModel", () => {
	it("keeps letters only, counts keystrokes and two-letter pairs", () => {
		const model = buildModel(
			{ a: typical(100), " ": typical(300), ",": typical(10) },
			{ th: typical(50), "t ": typical(50), x: typical(50) },
		);
		expect([...model.keys.keys()]).toEqual(["a"]);
		expect(model.keystrokes).toBe(410);
		expect([...model.bigrams.keys()]).toEqual(["th"]);
	});
});

describe("beta", () => {
	it("grows from 0 to 2.5 over the first 500 keystrokes", () => {
		expect(beta(0)).toBe(0);
		expect(beta(250)).toBe(1.25);
		expect(beta(500)).toBe(2.5);
		expect(beta(10_000)).toBe(2.5);
	});
});

describe("wordScore", () => {
	const model = {
		keys: new Map([
			["q", 5],
			["z", 50],
		]),
		bigrams: new Map([["th", 3]]),
		keystrokes: 1000,
	};

	it("is 1 for a word of typical letters", () => {
		expect(wordScore("abc", model)).toBe(1);
	});

	it("rises with a weak letter, even in a long word", () => {
		expect(wordScore("queue", model)).toBeGreaterThan(2.5);
		expect(wordScore("antiquarian", model)).toBeGreaterThan(2.5);
	});

	it("caps any one letter's weight", () => {
		expect(wordScore("z", model)).toBe(6);
	});

	it("adds a weak letter pair", () => {
		expect(wordScore("the", model) - wordScore("tbe", model)).toBe(1);
	});
});

describe("focusOf", () => {
	const model = {
		keys: new Map([
			["a", 1],
			["q", 3],
			["z", 2],
			["x", 1.05],
		]),
		bigrams: new Map([["th", 1.5]]),
		keystrokes: 1000,
	};

	it("names the clearly weak keys and pairs, weakest first", () => {
		expect(focusOf(model)).toEqual({ keys: ["q", "z"], bigrams: ["th"] });
		expect(focusOf(model, 1, 0)).toEqual({ keys: ["q"], bigrams: [] });
	});

	it("has no focus without history", () => {
		expect(focusOf({ ...model, keystrokes: 0 })).toEqual({
			keys: [],
			bigrams: [],
		});
	});
});

describe("smartWords", () => {
	const pool = Array.from({ length: 1000 }, (_, i) =>
		i % 10 === 0 ? `q${i}` : `w${i}`,
	);

	it("returns the count asked for, from the pool", () => {
		const words = smartWords(pool, emptyModel(), 50, seeded());
		expect(words).toHaveLength(50);
		for (const w of words) expect(pool).toContain(w);
	});

	it("leans toward words with weak letters once there is history", () => {
		const model = {
			keys: new Map([["q", 5]]),
			bigrams: new Map(),
			keystrokes: 2000,
		};
		const words = smartWords(pool, model, 400, seeded(3));
		const share = words.filter((w) => w.startsWith("q")).length / words.length;
		// 10% of the pool, but several times that share of the text.
		expect(share).toBeGreaterThan(0.4);
	});

	it("is plain random for a new typist", () => {
		const model = {
			keys: new Map([["q", 5]]),
			bigrams: new Map(),
			keystrokes: 0,
		};
		const words = smartWords(pool, model, 400, seeded(3));
		const share = words.filter((w) => w.startsWith("q")).length / words.length;
		expect(share).toBeLessThan(0.2);
	});

	it("avoids recently shown words", () => {
		const recent = pool.slice(0, 40);
		const words = smartWords(
			pool.slice(0, 200),
			emptyModel(),
			10,
			seeded(),
			recent,
		);
		expect(words.filter((w) => recent.includes(w))).toEqual([]);
	});

	it("never returns an empty test", () => {
		expect(smartWords([], emptyModel(), 10)).toEqual([]);
		const broken = {
			keys: new Map([["w", Number.NaN]]),
			bigrams: new Map(),
			keystrokes: 900,
		};
		expect(smartWords(["w1", "w2"], broken, 5, seeded())).toHaveLength(5);
	});
});
