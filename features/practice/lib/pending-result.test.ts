import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	clearPendingResult,
	PENDING_RESULT_TTL_MS,
	peekPendingResult,
	stashPendingResult,
} from "./pending-result";

const memory = new Map<string, string>();
vi.stubGlobal("window", {
	localStorage: {
		getItem: (k: string) => memory.get(k) ?? null,
		setItem: (k: string, v: string) => memory.set(k, v),
		removeItem: (k: string) => memory.delete(k),
	},
});

describe("pending guest result", () => {
	beforeEach(() => clearPendingResult());

	it("round-trips the latest result", () => {
		stashPendingResult({ attemptId: "a", wpm: 10 }, 1000);
		stashPendingResult({ attemptId: "b", wpm: 20 }, 2000);
		expect(peekPendingResult(2500)).toEqual({ attemptId: "b", wpm: 20 });
	});

	it("expires after the TTL", () => {
		stashPendingResult({ attemptId: "a" }, 0);
		expect(peekPendingResult(PENDING_RESULT_TTL_MS + 1)).toBeNull();
		expect(peekPendingResult(0)).toBeNull();
	});

	it("ignores corrupt data", () => {
		memory.set("tmq-pending-result", "{nope");
		expect(peekPendingResult()).toBeNull();
	});
});
