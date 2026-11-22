export const COLOR_SCHEME_KEY = "tmq-color-scheme";
export const DEFAULT_COLOR_SCHEME = "lightning-mcqueen";

export const COLOR_SCHEMES = [
	{
		name: "lightning-mcqueen",
		label: "Lightning (red)",
		swatches: ["hsl(12, 90%, 55%)", "hsl(40, 100%, 50%)", "hsl(28, 90%, 60%)"],
	},
	{
		name: "chick-hicks",
		label: "Chick (green)",
		swatches: [
			"hsl(150, 90%, 40%)",
			"hsl(150, 70%, 50%)",
			"hsl(110, 90%, 55%)",
		],
	},
	{
		name: "strip-weathers",
		label: "The King (blue)",
		swatches: [
			"hsl(220, 85%, 55%)",
			"hsl(200, 70%, 45%)",
			"hsl(240, 80%, 60%)",
		],
	},
] as const;

export type ColorScheme = (typeof COLOR_SCHEMES)[number]["name"];

export function readColorScheme(): ColorScheme {
	try {
		const saved = localStorage.getItem(COLOR_SCHEME_KEY);
		if (COLOR_SCHEMES.some((s) => s.name === saved))
			return saved as ColorScheme;
	} catch {
		// storage unavailable
	}
	return DEFAULT_COLOR_SCHEME;
}

export function applyColorScheme(scheme: ColorScheme) {
	document.documentElement.dataset.theme = scheme;
	try {
		localStorage.setItem(COLOR_SCHEME_KEY, scheme);
	} catch {
		// storage unavailable
	}
}

/** Inline script for <head>: applies the saved scheme before first paint. */
export const colorSchemeScript = `try{var s=localStorage.getItem(${JSON.stringify(
	COLOR_SCHEME_KEY,
)});if(${JSON.stringify(COLOR_SCHEMES.map((s) => s.name))}.indexOf(s)>-1)document.documentElement.dataset.theme=s}catch(e){}`;
