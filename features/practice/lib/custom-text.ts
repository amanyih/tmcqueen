/**
 * "Your text": anything pasted in to practice on, kept in this browser.
 * Normalised so it's typeable on a normal keyboard: curly quotes and dashes
 * become plain ones and all whitespace becomes single spaces.
 */
const KEY = "keys:custom-text";
/** Long enough for a page of a book, short enough to finish in one sitting. */
export const CUSTOM_MAX_CHARS = 3000;
export const CUSTOM_EVENT = "keys:custom-text";

export function normalizeCustomText(raw: string): string {
	return raw
		.replace(/[‘’‚′]/g, "'")
		.replace(/[“”„″]/g, '"')
		.replace(/[–—−]/g, "-")
		.replace(/…/g, "...")
		.replace(/[  -​  　]/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, CUSTOM_MAX_CHARS)
		.trim();
}

export function readCustomText(): string {
	try {
		return localStorage.getItem(KEY) ?? "";
	} catch {
		return "";
	}
}

/** Saves (normalised) and tells the practice page to load it. */
export function saveCustomText(raw: string): string {
	const text = normalizeCustomText(raw);
	try {
		localStorage.setItem(KEY, text);
	} catch {
		// storage unavailable: it still works for this round
	}
	window.dispatchEvent(new CustomEvent(CUSTOM_EVENT));
	return text;
}

export const customWords = (text: string) => (text ? text.split(" ") : []);
