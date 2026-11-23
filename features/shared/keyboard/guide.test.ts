import { describe, expect, it } from "vitest";
import { guideFor } from "./guide";

describe("keyboard guide", () => {
	it("maps letters to their finger", () => {
		expect(guideFor("f", "qwerty")).toEqual({
			key: "f",
			finger: "L-index",
			shift: null,
		});
		expect(guideFor("p", "qwerty")?.finger).toBe("R-pinky");
	});

	it("uses the other hand's shift for capitals and symbols", () => {
		expect(guideFor("A", "qwerty")).toMatchObject({ key: "a", shift: "right" });
		expect(guideFor("K", "qwerty")).toMatchObject({ key: "k", shift: "left" });
		expect(guideFor("?", "qwerty")).toMatchObject({ key: "/", shift: "left" });
		expect(guideFor("!", "qwerty")).toMatchObject({ key: "1", shift: "right" });
	});

	it("puts space on the thumbs", () => {
		expect(guideFor(" ", "qwerty")).toEqual({
			key: " ",
			finger: "thumb",
			shift: null,
		});
	});

	it("follows the layout", () => {
		expect(guideFor("a", "azerty")).toMatchObject({ finger: "L-pinky" });
		expect(guideFor("q", "azerty")).toMatchObject({ finger: "L-pinky" });
		expect(guideFor("e", "dvorak")).toMatchObject({ finger: "L-middle" });
	});

	it("falls back to the base letter for accents, and gives up otherwise", () => {
		expect(guideFor("é", "qwerty")).toMatchObject({ key: "e" });
		expect(guideFor("ሰ", "qwerty")).toBeNull();
		expect(guideFor("", "qwerty")).toBeNull();
	});
});
