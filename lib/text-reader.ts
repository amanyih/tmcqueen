import type { PassageLength } from "@/features/practice/search-params";
import { languageInfo } from "@/features/shared/languages";

/** Languages with public-domain passages (public/static/texts/<code>.json). */
export const TEXT_CODES = ["en", "es", "fr", "de", "pt", "it", "nl"];

export const hasTexts = (language: string) =>
	TEXT_CODES.includes(languageInfo(language).code);

type TextFile = {
	sources: { title: string; author: string }[];
} & Record<PassageLength, [string, number][]>;

export type Passage = {
	words: string[];
	title: string;
	author: string;
};

const cache = new Map<string, Promise<TextFile | null>>();

function load(code: string) {
	let pending = cache.get(code);
	if (!pending) {
		pending = fetch(`/static/texts/${code}.json`)
			.then((r) => (r.ok ? (r.json() as Promise<TextFile>) : null))
			.catch(() => {
				cache.delete(code);
				return null;
			});
		cache.set(code, pending);
	}
	return pending;
}

/** A random passage of the given length, avoiding the previous one. */
export async function getPassage(
	language: string,
	length: PassageLength,
	previous?: string,
): Promise<Passage | null> {
	const file = await load(languageInfo(language).code);
	const list = file?.[length];
	if (!file || !list?.length) return null;
	let pick = list[Math.floor(Math.random() * list.length)];
	if (list.length > 1 && pick[0].startsWith(previous ?? "\u0000")) {
		pick = list[(list.indexOf(pick) + 1) % list.length];
	}
	const source = file.sources[pick[1]];
	return {
		words: pick[0].split(" ").filter(Boolean),
		title: source?.title ?? "",
		author: source?.author ?? "",
	};
}
