/**
 * Turning a piece of a web page into something to type.
 *
 * The page is never changed. Each character of the test text keeps a pointer
 * back to the exact characters on the page it came from, so typing can colour
 * them (with the CSS Highlight API) and the caret can sit on them.
 */

/** Where one test character came from on the page (null: an added space). */
export type Source = { node: Text; start: number; end: number } | null;

export type Passage = {
	/** Words separated by single spaces, no leading or trailing space. */
	text: string;
	/** One entry per code point of `text`. */
	sources: Source[];
};

/** Longest stretch typed in one go; longer selections continue in chunks. */
export const CHUNK_CHARS = 600;
/** Shortest text worth a test. */
export const MIN_CHARS = 12;
/** Stop reading the page after this much (a select-all on a huge page). */
const MAX_READ = 20_000;

/** Characters people can't type on a normal keyboard, mapped to ones they can. */
const TYPABLE: Record<string, string> = {
	"‘": "'",
	"’": "'",
	"‚": "'",
	"‛": "'",
	"′": "'",
	ʼ: "'",
	"“": '"',
	"”": '"',
	"„": '"',
	"‟": '"',
	"″": '"',
	"«": '"',
	"»": '"',
	"‐": "-",
	"‑": "-",
	"‒": "-",
	"–": "-",
	"—": "-",
	"―": "-",
	"−": "-",
	"…": "...",
	"•": "-",
};

/** Invisible or decorative characters that are skipped. */
const SKIP_CHAR =
	/\u00AD|[\u200B-\u200F]|[\u2060-\u2064]|\uFEFF|\uFE0E|\uFE0F|\p{Extended_Pictographic}/u;

const SKIP_TAGS = new Set([
	"SCRIPT",
	"STYLE",
	"NOSCRIPT",
	"TEMPLATE",
	"TEXTAREA",
	"INPUT",
	"SELECT",
	"OPTION",
	"BUTTON",
	"SVG",
	"CANVAS",
	"MATH",
	"IFRAME",
]);

export type Env = {
	/** Whether an element's text is shown on the page. */
	visible: (el: Element) => boolean;
	/** Whether an element starts its own block (a paragraph, list item...). */
	isBlock: (el: Element) => boolean;
};

export const browserEnv: Env = {
	visible: (el) =>
		typeof el.checkVisibility === "function"
			? el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
			: getComputedStyle(el).visibility !== "hidden",
	isBlock: (el) => {
		const display = getComputedStyle(el).display;
		return !display.startsWith("inline") && display !== "contents";
	},
};

/**
 * Reads the text in `range` as it reads on screen: whitespace collapsed,
 * a space between blocks and at line breaks, hidden text left out, and
 * typographic marks turned into keys you can press.
 */
export function readRange(range: Range, env: Env = browserEnv): Passage {
	const chars: string[] = [];
	const sources: Source[] = [];
	const push = (ch: string, source: Source) => {
		if (ch === " ") {
			if (chars.length === 0 || chars[chars.length - 1] === " ") return;
		}
		chars.push(ch);
		sources.push(source);
	};
	let pendingBreak = false;

	const root = range.commonAncestorContainer;
	const doc = root.ownerDocument ?? (root as Document);
	const rejected = new WeakMap<Element, boolean>();
	const rejectedEl = (el: Element): boolean => {
		const known = rejected.get(el);
		if (known !== undefined) return known;
		const out =
			SKIP_TAGS.has(el.tagName.toUpperCase()) ||
			el.getAttribute("aria-hidden") === "true" ||
			el.closest("[data-keys-ui]") !== null ||
			!env.visible(el);
		rejected.set(el, out);
		return out;
	};

	const walker = doc.createTreeWalker(
		root.nodeType === Node.TEXT_NODE ? (root.parentNode ?? root) : root,
		NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
		{
			acceptNode(node) {
				if (!range.intersectsNode(node)) return NodeFilter.FILTER_REJECT;
				if (node.nodeType === Node.ELEMENT_NODE) {
					return rejectedEl(node as Element)
						? NodeFilter.FILTER_REJECT
						: NodeFilter.FILTER_ACCEPT;
				}
				return NodeFilter.FILTER_ACCEPT;
			},
		},
	);

	let read = 0;
	for (let node = walker.nextNode(); node; node = walker.nextNode()) {
		if (read > MAX_READ) break;
		if (node.nodeType === Node.ELEMENT_NODE) {
			const el = node as Element;
			if (el.tagName === "BR" || env.isBlock(el)) pendingBreak = true;
			continue;
		}
		const text = node as Text;
		const data = text.data;
		const start = text === range.startContainer ? range.startOffset : 0;
		const end = text === range.endContainer ? range.endOffset : data.length;
		if (start >= end) continue;

		for (let i = start; i < end; ) {
			const cp = data.codePointAt(i) ?? 0;
			const ch = String.fromCodePoint(cp);
			const width = ch.length;
			const source = { node: text, start: i, end: i + width };
			i += width;
			read++;
			if (SKIP_CHAR.test(ch)) continue;
			if (/\s/u.test(ch)) {
				push(" ", source);
				pendingBreak = false;
				continue;
			}
			if (pendingBreak) {
				push(" ", null);
				pendingBreak = false;
			}
			const mapped = TYPABLE[ch];
			if (mapped) for (const m of mapped) push(m, source);
			else push(ch, source);
		}
	}
	while (chars[chars.length - 1] === " ") {
		chars.pop();
		sources.pop();
	}
	return { text: chars.join(""), sources };
}

/**
 * Splits a long passage into stretches of about `size` characters, ending
 * each at a sentence where possible, else at a word.
 */
export function chunk(passage: Passage, size = CHUNK_CHARS): Passage[] {
	const chars = Array.from(passage.text);
	const out: Passage[] = [];
	let from = 0;
	while (from < chars.length) {
		let to = Math.min(chars.length, from + size);
		if (to < chars.length) {
			const window = chars.slice(from, to).join("");
			const sentence = Math.max(
				window.lastIndexOf(". "),
				window.lastIndexOf("! "),
				window.lastIndexOf("? "),
			);
			const space = window.lastIndexOf(" ");
			const cut = sentence > size * 0.4 ? sentence + 1 : space;
			// Code point index of the cut (window may hold surrogate pairs).
			if (cut > 0) to = from + Array.from(window.slice(0, cut)).length;
		}
		// Chunks start on a word (spaces are skipped below) and end before one.
		const text = chars.slice(from, to).join("").trimEnd();
		const sources = passage.sources.slice(from, from + Array.from(text).length);
		if (text) out.push({ text, sources });
		from = to;
		while (chars[from] === " ") from++;
	}
	return out;
}

/** Whether a passage is worth typing (not just a word or two). */
export function typable(passage: Passage) {
	return (
		Array.from(passage.text).length >= MIN_CHARS && passage.text.includes(" ")
	);
}

/** The paragraph (or other block) holding `node`: its nearest block ancestor. */
export function blockOf(node: Node, env: Env = browserEnv): Element | null {
	let el =
		node.nodeType === Node.ELEMENT_NODE
			? (node as Element)
			: node.parentElement;
	while (el && el !== el.ownerDocument.body) {
		if (env.isBlock(el)) return el;
		el = el.parentElement;
	}
	return el;
}

/** A range over the whole of `el`. */
export function rangeOver(el: Element): Range {
	const range = el.ownerDocument.createRange();
	range.selectNodeContents(el);
	return range;
}

/**
 * The next paragraph after `node` with enough text to type, or null at the
 * end of the page.
 */
export function nextBlockAfter(
	node: Node,
	env: Env = browserEnv,
): Element | null {
	const doc = node.ownerDocument;
	if (!doc?.body) return null;
	const current = blockOf(node, env);
	const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
	walker.currentNode = node;
	for (let next = walker.nextNode(); next; next = walker.nextNode()) {
		if (!next.textContent?.trim()) continue;
		const block = blockOf(next, env);
		if (!block || block === current || current?.contains(block)) continue;
		if (block.contains(node)) continue;
		const passage = readRange(rangeOver(block), env);
		if (typable(passage)) return block;
	}
	return null;
}
