import { languageInfo } from "@/features/shared/languages";
import type { WordsRequest } from "@/types";

const cache = new Map<string, Promise<string[]>>();

/** A language's word list, most frequent first (cached). */
export function loadWordList(language: string): Promise<string[]> {
	const file = languageInfo(language).file;
	let pending = cache.get(file);
	if (!pending) {
		pending = fetch(`/static/${file}`)
			.then((response) => {
				if (!response.ok) throw new Error(response.statusText);
				return response.json() as Promise<{ words?: string[] }>;
			})
			.then((data) => (data.words ?? []).map((w) => w.trim()).filter(Boolean))
			.catch(() => {
				cache.delete(file);
				return [];
			});
		cache.set(file, pending);
	}
	return pending;
}

/** Random sample of `count` words (repeats allowed when the list is short). */
function sample(words: string[], count: number): string[] {
	const pool = words.slice();
	const result: string[] = [];
	while (result.length < count) {
		// Partial Fisher-Yates; wraps into a fresh round if count > pool size.
		const offset = result.length % pool.length;
		const remaining = pool.length - offset;
		const pick = offset + Math.floor(Math.random() * remaining);
		[pool[offset], pool[pick]] = [pool[pick], pool[offset]];
		result.push(pool[offset]);
	}
	return result;
}

const punctuationChars = [".", ",", "!", "?", ";", ":"];

/** Mixes in numbers and punctuation when the test asks for them. */
export function decorate(
	words: string[],
	req: Pick<WordsRequest, "numbers" | "punctuation">,
): string[] {
	return words.map((word) => {
		let next = word;
		if (req.numbers && Math.random() < 0.15) {
			next = String(Math.floor(Math.random() * 1000));
		}
		if (req.punctuation && Math.random() < 0.2) {
			next +=
				punctuationChars[Math.floor(Math.random() * punctuationChars.length)];
		}
		return next;
	});
}

export async function getWords(req: WordsRequest): Promise<string[]> {
	const words = await loadWordList(req.language);
	if (words.length === 0) {
		return ["ready", "set", "type"];
	}
	return decorate(sample(words, Math.max(1, req.count)), req);
}
