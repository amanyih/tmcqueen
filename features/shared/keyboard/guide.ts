import { type Finger, type LayoutId, positionOf } from "./layouts";

/** US shifted symbols → the key they live on. */
const SHIFTED: Record<string, string> = {
	"!": "1",
	"@": "2",
	"#": "3",
	$: "4",
	"%": "5",
	"^": "6",
	"&": "7",
	"*": "8",
	"(": "9",
	")": "0",
	_: "-",
	"+": "=",
	"{": "[",
	"}": "]",
	"|": "\\",
	":": ";",
	'"': "'",
	"<": ",",
	">": ".",
	"?": "/",
	"~": "`",
};

export type GuideKey = {
	/** The key to press (lowercase, unshifted), or " " for space. */
	key: string;
	finger: Finger | "thumb";
	/** Hold this shift (the one on the other hand), if any. */
	shift: "left" | "right" | null;
};

const stripAccents = (char: string) =>
	char.normalize("NFD").replace(/\p{M}/gu, "");

/**
 * Which key and finger type `char` on a layout. Capitals and shifted symbols
 * add the shift key of the other hand (touch-typing style). Accented letters
 * fall back to their base letter. Null when the layout has no such key.
 */
export function guideFor(char: string, layout: LayoutId): GuideKey | null {
	if (!char) return null;
	if (char === " ") return { key: " ", finger: "thumb", shift: null };
	const candidates = [char, SHIFTED[char], stripAccents(char)].filter(
		(c): c is string => Boolean(c),
	);
	for (const c of candidates) {
		const pos = positionOf(c, layout);
		if (!pos) continue;
		const lower = c.toLowerCase();
		const needsShift =
			(char !== char.toLowerCase() && /\p{L}/u.test(char)) ||
			(SHIFTED[char] !== undefined && positionOf(char, layout) === undefined);
		return {
			key: lower,
			finger: pos.finger,
			shift: needsShift ? (pos.hand === "left" ? "right" : "left") : null,
		};
	}
	return null;
}
