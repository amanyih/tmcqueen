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
	{
		name: "sally",
		label: "Sally (teal)",
		swatches: [
			"hsl(182, 85%, 27%)",
			"hsl(178, 70%, 48%)",
			"hsl(182, 10%, 20%)",
		],
	},
	{
		name: "ramone",
		label: "Ramone (purple)",
		swatches: [
			"hsl(268, 60%, 50%)",
			"hsl(268, 85%, 72%)",
			"hsl(268, 10%, 20%)",
		],
	},
	{
		name: "mater",
		label: "Mater (amber)",
		swatches: ["hsl(28, 90%, 38%)", "hsl(36, 95%, 58%)", "hsl(30, 10%, 20%)"],
	},
	{
		name: "flo",
		label: "Flo (pink)",
		swatches: [
			"hsl(332, 75%, 44%)",
			"hsl(330, 85%, 70%)",
			"hsl(332, 10%, 20%)",
		],
	},
	{
		name: "graphite",
		label: "Graphite",
		swatches: ["hsl(220, 12%, 22%)", "hsl(220, 10%, 85%)", "hsl(220, 8%, 16%)"],
	},
	{
		name: "high-contrast",
		label: "High contrast",
		swatches: ["hsl(224, 100%, 32%)", "hsl(0, 0%, 100%)", "hsl(0, 0%, 0%)"],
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
