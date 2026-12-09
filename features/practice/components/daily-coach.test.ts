import { describe, expect, it } from "vitest";
import { clockUntil } from "./daily-coach";

const END = "2026-12-11T00:00:00.000Z";
const at = (iso: string) => new Date(iso).getTime();

describe("the time until the next daily", () => {
	it("reads as hours, minutes and seconds", () => {
		expect(clockUntil(END, at("2026-12-10T18:47:51.000Z"))).toBe("05:12:09");
	});

	it("rounds a part second up, so it shows 00:00:00 only at the end", () => {
		expect(clockUntil(END, at("2026-12-10T23:59:59.400Z"))).toBe("00:00:01");
		expect(clockUntil(END, at(END))).toBe("00:00:00");
	});

	it("never goes below zero", () => {
		expect(clockUntil(END, at("2026-12-11T00:00:05.000Z"))).toBe("00:00:00");
	});

	it("a whole day ahead is 24:00:00", () => {
		expect(clockUntil(END, at("2026-12-10T00:00:00.000Z"))).toBe("24:00:00");
	});
});
