import { describe, expect, it } from "vitest";
import { FINGERS, keyMap, LAYOUTS, type LayoutId, positionOf } from "./layouts";

describe("keyboard layouts", () => {
	it.each(Object.keys(LAYOUTS) as LayoutId[])(
		"%s has four rows and no duplicate keys",
		(id) => {
			const { rows } = LAYOUTS[id];
			expect(rows).toHaveLength(4);
			const keys = rows.flatMap((r) => Array.from(r));
			expect(new Set(keys).size).toBe(keys.length);
			// Every letter a–z is somewhere on the board.
			for (const ch of "abcdefghijklmnopqrstuvwxyz")
				expect(keyMap(id).has(ch), `${id} ${ch}`).toBe(true);
		},
	);

	it("puts the home row on the expected fingers (QWERTY)", () => {
		const fingers = Array.from("asdfjkl;").map((c) => positionOf(c)?.finger);
		expect(fingers).toEqual([
			"L-pinky",
			"L-ring",
			"L-middle",
			"L-index",
			"R-index",
			"R-middle",
			"R-ring",
			"R-pinky",
		]);
		expect(positionOf("g")?.finger).toBe("L-index");
		expect(positionOf("h")?.finger).toBe("R-index");
	});

	it("splits hands and looks up capitals", () => {
		expect(positionOf("Q")).toMatchObject({ row: 1, col: 0, hand: "left" });
		expect(positionOf("p")?.hand).toBe("right");
		expect(positionOf("é")).toBeUndefined();
	});

	it("follows the chosen layout", () => {
		expect(positionOf("a", "azerty")).toMatchObject({
			row: 1,
			finger: "L-pinky",
		});
		expect(positionOf("q", "azerty")).toMatchObject({ row: 2 });
		expect(positionOf("e", "dvorak")).toMatchObject({
			row: 2,
			finger: "L-middle",
		});
		expect(positionOf("n", "colemak")).toMatchObject({ row: 2, hand: "right" });
		expect(FINGERS).toHaveLength(8);
	});
});
