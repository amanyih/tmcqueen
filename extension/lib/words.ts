import { languageInfo } from "@/features/shared/languages";

/**
 * The site's word lists, bundled so the popup works offline. Each language
 * is its own chunk, loaded the first time it's used.
 */
const LISTS = import.meta.glob<{ words?: string[] }>(
	"../../public/static/*.json",
	{
		import: "default",
	},
);

const cache = new Map<string, Promise<string[]>>();

/** A language's words, most frequent first. */
export function loadWords(language: string): Promise<string[]> {
	const file = languageInfo(language).file;
	let pending = cache.get(file);
	if (!pending) {
		const load = LISTS[`../../public/static/${file}`];
		pending = (load ? load() : Promise.resolve({ words: [] }))
			.then((data) => (data.words ?? []).map((w) => w.trim()).filter(Boolean))
			.catch(() => {
				cache.delete(file);
				return [] as string[];
			});
		cache.set(file, pending);
	}
	return pending;
}
