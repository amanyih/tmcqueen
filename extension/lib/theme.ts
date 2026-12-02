/**
 * The site's look, for the extension: same tokens as tmcqueen's globals.css
 * (Lightning accent by default; keep in sync with its [data-theme] blocks). On a page, light or dark follows the page
 * under the text, not the system, so the colours always sit well on it.
 */

export type Mode = "light" | "dark";

/** Accent per colour scheme, as on the site (HSL triplets). */
export const ACCENTS: Record<string, { light: string; dark: string }> = {
	"lightning-mcqueen": { light: "4 80% 42%", dark: "4 88% 63%" },
	"chick-hicks": { light: "152 75% 27%", dark: "152 55% 48%" },
	"strip-weathers": { light: "218 83% 45%", dark: "218 90% 68%" },
	sally: { light: "182 85% 24%", dark: "178 70% 48%" },
	ramone: { light: "268 60% 50%", dark: "268 85% 72%" },
	mater: { light: "28 90% 32%", dark: "36 95% 58%" },
	flo: { light: "332 75% 44%", dark: "330 85% 70%" },
	graphite: { light: "220 12% 22%", dark: "220 10% 85%" },
	"high-contrast": { light: "224 100% 32%", dark: "210 100% 72%" },
};

export const TOKENS: Record<Mode, Record<string, string>> = {
	light: {
		background: "0 0% 99%",
		foreground: "0 0% 9%",
		card: "0 0% 100%",
		muted: "0 0% 40%",
		subtle: "0 0% 52%",
		border: "0 0% 89%",
		error: "0 72% 46%",
		success: "142 64% 30%",
	},
	dark: {
		background: "0 0% 7%",
		foreground: "0 0% 93%",
		card: "0 0% 9%",
		muted: "0 0% 66%",
		subtle: "0 0% 55%",
		border: "0 0% 18%",
		error: "0 84% 64%",
		success: "142 60% 50%",
	},
};

/** CSS custom properties for a mode and accent. */
export function themeVars(
	mode: Mode,
	accent = "lightning-mcqueen",
): Record<string, string> {
	const a = ACCENTS[accent] ?? ACCENTS["lightning-mcqueen"];
	return {
		...Object.fromEntries(
			Object.entries(TOKENS[mode]).map(([k, v]) => [`--k-${k}`, v]),
		),
		"--k-accent": a[mode],
	};
}

function parseRgb(color: string): [number, number, number, number] | null {
	const m = color.match(/rgba?\(([^)]+)\)/);
	if (!m) return null;
	const parts = m[1]
		.split(/[,\s/]+/)
		.filter(Boolean)
		.map(Number);
	if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null;
	return [parts[0], parts[1], parts[2], parts[3] ?? 1];
}

/**
 * Light or dark, from the first opaque background behind `el` (and the
 * colour of its text when the background can't be read).
 */
export function pageMode(el: Element | null): Mode {
	for (let node = el; node; node = node.parentElement) {
		const rgb = parseRgb(getComputedStyle(node).backgroundColor);
		if (rgb && rgb[3] > 0.5) return luminance(rgb) < 0.4 ? "dark" : "light";
	}
	const root = parseRgb(
		getComputedStyle(document.documentElement).backgroundColor,
	);
	if (root && root[3] > 0.5) return luminance(root) < 0.4 ? "dark" : "light";
	const text = el ? parseRgb(getComputedStyle(el).color) : null;
	if (text) return luminance(text) > 0.6 ? "dark" : "light";
	return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function luminance([r, g, b]: [number, number, number, number]) {
	return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}
