import {
	blockOf,
	chunk,
	nextBlockAfter,
	type Passage,
	rangeOver,
	readRange,
	typable,
} from "./passage";
import { PageSession } from "./session";
import { getSettings } from "./store";
import { pageMode } from "./theme";

let active: PageSession | null = null;
let pointer = { x: innerWidth / 2, y: innerHeight / 3 };

/** Remembers where the pointer is, for the shortcut with nothing selected. */
export function trackPointer() {
	addEventListener(
		"mousemove",
		(e) => {
			pointer = { x: e.clientX, y: e.clientY };
		},
		{ passive: true, capture: true },
	);
}

export function isTyping() {
	return active !== null;
}

/** The text to type: the selection, else the paragraph under the pointer. */
export function pickRange(selection = getSelection()): Range | null {
	if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
		return selection.getRangeAt(0).cloneRange();
	}
	const under = document.elementFromPoint(pointer.x, pointer.y);
	if (!under || under.closest("[data-keys-ui]")) return null;
	const block = blockOf(under);
	return block && block !== document.body ? rangeOver(block) : null;
}

export type StartOutcome = "started" | "too-short" | "unsupported" | "nothing";

/** Starts typing `range` in place (chunked when long). */
export async function startTyping(
	range: Range | null,
	onGone?: () => void,
): Promise<StartOutcome> {
	if (!PageSession.supported()) return "unsupported";
	if (!range) return "nothing";
	const passage = readRange(range);
	if (!typable(passage)) return "too-short";

	active?.stop();
	getSelection()?.removeAllRanges();
	const chunks = chunk(passage);
	const settings = await getSettings();
	const firstNode = passage.sources.find(Boolean)?.node ?? null;
	const byBlock = new Map<Element, Passage[]>();

	/** What follows `current`: its next chunk, else the next paragraph. */
	const following = (current: Passage): Passage | null => {
		const i = chunks.indexOf(current);
		if (i >= 0 && i + 1 < chunks.length) return chunks[i + 1];
		const last = [...current.sources].reverse().find(Boolean)?.node;
		const block = last ? nextBlockAfter(last) : null;
		if (!block) return null;
		// Finishing the same passage twice ("Again") must not add it twice.
		let more = byBlock.get(block);
		if (!more) {
			more = chunk(readRange(rangeOver(block)));
			byBlock.set(block, more);
			chunks.push(...more);
		}
		return more[0] ?? null;
	};

	const session: PageSession = new PageSession({
		passage: chunks[0],
		mode: pageMode(firstNode?.parentElement ?? null),
		accent: settings.accent,
		next: following,
		onEnd: () => {
			if (active === session) active = null;
		},
		onGone: () => onGone?.(),
	});
	active = session;
	session.start();
	return "started";
}
