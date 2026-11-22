export const COLOR_SCHEME_KEY = "tmq-color-scheme";
export const DEFAULT_COLOR_SCHEME = "lightning-mcqueen";

export const COLOR_SCHEMES = [
	{
		name: "lightning-mcqueen",
		label: "Lightning (red)",
		swatches: ["hsl(4, 80%, 46%)", "hsl(4, 88%, 63%)", "hsl(4, 10%, 20%)"],
	},
	{
		name: "chick-hicks",
		label: "Chick (green)",
		swatches: [
			"hsl(152, 75%, 27%)",
			"hsl(152, 55%, 48%)",
			"hsl(152, 10%, 20%)",
		],
	},
	{
		name: "strip-weathers",
		label: "The King (blue)",
		swatches: [
			"hsl(218, 83%, 50%)",
			"hsl(218, 90%, 68%)",
			"hsl(218, 10%, 20%)",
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
