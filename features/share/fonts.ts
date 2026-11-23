import { readFile } from "node:fs/promises";

let cached: Promise<
	{ name: string; data: Buffer; weight: 400 | 700 }[]
> | null = null;

/** Geist (OFL) for share cards, so they match the site's type. */
export function cardFonts() {
	cached ??= Promise.all([
		readFile(new URL("./fonts/Geist-Regular.ttf", import.meta.url)).then(
			(data) => ({ name: "Geist", data, weight: 400 as const }),
		),
		readFile(new URL("./fonts/Geist-Bold.ttf", import.meta.url)).then(
			(data) => ({ name: "Geist", data, weight: 700 as const }),
		),
	]);
	return cached;
}
