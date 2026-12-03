import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	addLocalStats,
	clearLocalStats,
	localStatLanguages,
	readLocalStats,
} from "./local-key-stats";

/** A minimal in-memory localStorage. */
class MemoryStorage implements Storage {
	private data = new Map<string, string>();
	get length() {
		return this.data.size;
	}
	clear() {
		this.data.clear();
	}
	getItem(key: string) {
		return this.data.get(key) ?? null;
	}
	key(i: number) {
		return [...this.data.keys()][i] ?? null;
	}
	removeItem(key: string) {
		this.data.delete(key);
	}
	setItem(key: string, value: string) {
		this.data.set(key, value);
	}
}

let storage: MemoryStorage;
beforeEach(() => {
	storage = new MemoryStorage();
	vi.stubGlobal("window", { localStorage: storage });
	return () => vi.unstubAllGlobals();
});

describe("local key stats", () => {
	it("starts empty", () => {
		expect(readLocalStats("english")).toEqual({
			keyStats: {},
			bigramStats: {},
		});
	});

	it("adds each test's stats to what's stored, per language", () => {
		addLocalStats("english", {
			keyStats: { a: [10, 1, 1000, 9] },
			bigramStats: { th: [4, 0, 400, 4] },
		});
		addLocalStats("english", {
			keyStats: { a: [5, 0, 500, 5], B: [2, 1, 0, 0] },
			bigramStats: {},
		});
		addLocalStats("spanish", {
			keyStats: { ñ: [3, 1, 0, 0] },
			bigramStats: {},
		});

		expect(readLocalStats("english")).toEqual({
			keyStats: { a: [15, 1, 1500, 14], b: [2, 1, 0, 0] },
			bigramStats: { th: [4, 0, 400, 4] },
		});
		expect(readLocalStats("spanish").keyStats).toEqual({ ñ: [3, 1, 0, 0] });
		expect(localStatLanguages().sort()).toEqual(["english", "spanish"]);
	});

	it("keeps only the most-typed entries the API will accept", () => {
		const many = Object.fromEntries(
			Array.from({ length: 500 }, (_, i) => [
				`k${i}`,
				[i + 1, 0, 0, 0] as [number, number, number, number],
			]),
		);
		addLocalStats("english", { keyStats: many, bigramStats: {} });
		const stored = readLocalStats("english").keyStats;
		expect(Object.keys(stored)).toHaveLength(450);
		expect(stored.k499).toBeDefined();
		expect(stored.k0).toBeUndefined();
	});

	it("starts over from corrupt storage", () => {
		storage.setItem("keys-weakness-english", "{not json");
		expect(readLocalStats("english")).toEqual({
			keyStats: {},
			bigramStats: {},
		});
		storage.setItem("keys-weakness-english", "null");
		expect(readLocalStats("english")).toEqual({
			keyStats: {},
			bigramStats: {},
		});
	});

	it("cleans impossible numbers on read", () => {
		storage.setItem(
			"keys-weakness-english",
			JSON.stringify({ keyStats: { a: [5, 9, 0, 0] }, bigramStats: {} }),
		);
		expect(readLocalStats("english").keyStats).toEqual({ a: [5, 5, 0, 0] });
	});

	it("clears one language after it's merged into the account", () => {
		addLocalStats("english", {
			keyStats: { a: [1, 0, 0, 0] },
			bigramStats: {},
		});
		addLocalStats("french", { keyStats: { é: [1, 0, 0, 0] }, bigramStats: {} });
		clearLocalStats("english");
		expect(localStatLanguages()).toEqual(["french"]);
	});

	it("ignores other keys in storage", () => {
		storage.setItem("tmq-preferences", "{}");
		expect(localStatLanguages()).toEqual([]);
	});

	it("works (as empty) where storage is blocked", () => {
		vi.stubGlobal("window", {
			get localStorage(): Storage {
				throw new Error("blocked");
			},
		});
		expect(readLocalStats("english")).toEqual({
			keyStats: {},
			bigramStats: {},
		});
		expect(() =>
			addLocalStats("english", {
				keyStats: { a: [1, 0, 0, 0] },
				bigramStats: {},
			}),
		).not.toThrow();
		expect(localStatLanguages()).toEqual([]);
	});
});
