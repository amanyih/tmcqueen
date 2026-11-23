/**
 * Physical keyboard layouts: which row, column, finger and hand each
 * character lives on. Used for finger/hand stats and keyboard heatmaps.
 */
export type LayoutId = "qwerty" | "azerty" | "qwertz" | "dvorak" | "colemak";

export type Finger =
	| "L-pinky"
	| "L-ring"
	| "L-middle"
	| "L-index"
	| "R-index"
	| "R-middle"
	| "R-ring"
	| "R-pinky";

export const FINGERS: Finger[] = [
	"L-pinky",
	"L-ring",
	"L-middle",
	"L-index",
	"R-index",
	"R-middle",
	"R-ring",
	"R-pinky",
];

export const FINGER_LABEL: Record<Finger, string> = {
	"L-pinky": "L pinky",
	"L-ring": "L ring",
	"L-middle": "L middle",
	"L-index": "L index",
	"R-index": "R index",
	"R-middle": "R middle",
	"R-ring": "R ring",
	"R-pinky": "R pinky",
};

/** Rows from the number row down; each string is the unshifted keys. */
export const LAYOUTS: Record<LayoutId, { name: string; rows: string[] }> = {
	qwerty: {
		name: "QWERTY",
		rows: ["1234567890-=", "qwertyuiop[]", "asdfghjkl;'", "zxcvbnm,./"],
	},
	azerty: {
		name: "AZERTY",
		rows: ["1234567890°+", "azertyuiop^$", "qsdfghjklmù", "wxcvbn,;:!"],
	},
	qwertz: {
		name: "QWERTZ",
		rows: ["1234567890ß´", "qwertzuiopü+", "asdfghjklöä", "yxcvbnm,.-"],
	},
	dvorak: {
		name: "Dvorak",
		rows: ["1234567890[]", "',.pyfgcrl/=", "aoeuidhtns-", ";qjkxbmwvz"],
	},
	colemak: {
		name: "Colemak",
		rows: ["1234567890-=", "qwfpgjluy;[]", "arstdhneio'", "zxcvbkm,./"],
	},
};

const COLUMN_FINGER: Finger[] = [
	"L-pinky",
	"L-ring",
	"L-middle",
	"L-index",
	"L-index",
	"R-index",
	"R-index",
	"R-middle",
	"R-ring",
	"R-pinky",
];

export type KeyPosition = {
	row: number;
	col: number;
	finger: Finger;
	hand: "left" | "right";
};

const cache = new Map<LayoutId, Map<string, KeyPosition>>();

/** Character (lowercased) → where it sits on the layout. */
export function keyMap(layout: LayoutId = "qwerty") {
	let map = cache.get(layout);
	if (map) return map;
	map = new Map();
	LAYOUTS[layout].rows.forEach((row, r) => {
		Array.from(row).forEach((ch, c) => {
			const finger = COLUMN_FINGER[Math.min(c, COLUMN_FINGER.length - 1)];
			map?.set(ch, {
				row: r,
				col: c,
				finger,
				hand: finger.startsWith("L") ? "left" : "right",
			});
		});
	});
	cache.set(layout, map);
	return map;
}

export function positionOf(char: string, layout: LayoutId = "qwerty") {
	return keyMap(layout).get(char.toLowerCase());
}
