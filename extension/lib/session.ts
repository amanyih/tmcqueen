import { computeMetrics } from "@/features/practice/engine/metrics";
import {
	backspace,
	caretPosition,
	createEngine,
	deleteWord,
	type EngineState,
	typeChar,
} from "@/features/practice/engine/typing-engine";
import { statMaps } from "@/features/practice/lib/key-stat-maps";
import {
	el,
	HL,
	installPageStyle,
	Overlay,
	type Rect,
	removePageStyle,
} from "./overlay";
import { blockOf, type Passage, type Source } from "./passage";
import { addResult, type PageResult } from "./store";
import type { Mode } from "./theme";

/** When an input event happened, on Date.now()'s clock (as on the site). */
function eventTime(event: Event) {
	const ago = performance.now() - event.timeStamp;
	return Date.now() - (Number.isFinite(ago) && ago > 0 && ago < 1000 ? ago : 0);
}

const IGNORED = /[\r\n\t]/;
const supported = () => typeof CSS !== "undefined" && "highlights" in CSS;

export type SessionOptions = {
	passage: Passage;
	mode: Mode;
	accent: string;
	/** What comes after a passage: its next chunk or block, or null at the end. */
	next: (current: Passage) => Passage | null;
	onEnd: () => void;
	/** Called when the page removed the text being typed. */
	onGone?: () => void;
};

/**
 * Typing one passage in place on the page. Letters are coloured with the
 * Highlight API, the caret sits on the page's own glyphs, and the page's
 * keyboard shortcuts don't fire while you type.
 */
export class PageSession {
	private overlay = new Overlay();
	private state: EngineState;
	private passage: Passage;
	private frame = 0;
	private lastCaret = "";
	private lastKeyAt = 0;
	private composing = false;
	private paused = false;
	private done = false;
	private cleanups: (() => void)[] = [];

	constructor(private opts: SessionOptions) {
		this.passage = opts.passage;
		this.state = createEngine(this.passage.text.split(" "));
	}

	static supported = supported;

	start() {
		installPageStyle(this.opts.mode, this.opts.accent);
		this.overlay.mount(this.opts.mode, this.opts.accent);
		this.bindInput();
		this.render();
		this.focus();
		this.loop();
		const first = this.rectAt(0);
		if (first) {
			this.overlay.showPill(
				first,
				["Type the underlined text. ", el("kbd", { text: "esc" }), " to stop"],
				{ ms: 2600 },
			);
		}
		this.scrollIntoView(true);
	}

	/** Ends the session and removes everything Keys added to the page. */
	stop() {
		cancelAnimationFrame(this.frame);
		for (const fn of this.cleanups) fn();
		this.cleanups = [];
		if (supported()) {
			for (const name of Object.values(HL)) CSS.highlights.delete(name);
		}
		removePageStyle();
		this.overlay.unmount();
		this.opts.onEnd();
	}

	private focus() {
		this.paused = false;
		this.overlay.input.focus({ preventScroll: true });
	}

	private bindInput() {
		const input = this.overlay.input;
		const on = <K extends keyof HTMLElementEventMap>(
			target: HTMLElement | Window | Document,
			type: K,
			fn: (e: HTMLElementEventMap[K]) => void,
			options?: AddEventListenerOptions,
		) => {
			target.addEventListener(type, fn as EventListener, options);
			this.cleanups.push(() =>
				target.removeEventListener(type, fn as EventListener, options),
			);
		};
		// Keys typed here are for the test, never the page's shortcuts.
		const swallow = (e: Event) => e.stopPropagation();
		on(input, "keyup", swallow);
		on(input, "keypress", swallow);
		on(input, "keydown", (e) => {
			e.stopPropagation();
			if (e.isComposing || this.composing) return;
			if (e.key === "Escape") {
				e.preventDefault();
				this.stop();
			} else if (e.key === "Backspace") {
				e.preventDefault();
				const at = eventTime(e);
				this.apply(
					e.ctrlKey || e.altKey || e.metaKey
						? deleteWord(this.state, at)
						: backspace(this.state, at),
				);
			} else if (e.key === "Tab" || e.key === "Enter") {
				e.preventDefault();
			}
		});
		const flush = (e: Event) => {
			const value = input.value;
			input.value = "";
			const at = eventTime(e);
			let state = this.state;
			for (const ch of Array.from(value)) {
				if (IGNORED.test(ch)) continue;
				state = typeChar(state, ch === " " ? " " : ch, at);
			}
			this.apply(state);
		};
		on(input, "input", (e) => {
			e.stopPropagation();
			if (!this.composing) flush(e);
		});
		on(input, "compositionstart", () => {
			this.composing = true;
		});
		on(input, "compositionend", (e) => {
			this.composing = false;
			flush(e);
		});
		on(input, "paste", (e) => e.preventDefault());
		on(input, "blur", () => {
			if (this.done) return;
			// Clicked away: pause, and offer to continue.
			setTimeout(() => {
				if (this.done || this.overlay.input.matches(":focus")) return;
				this.paused = true;
				this.render();
				const at = this.rectAt(caretPosition(this.state));
				if (at) {
					this.overlay.showPill(at, ["Paused"], {
						button: { label: "Continue", onClick: () => this.resume() },
					});
				}
			}, 0);
		});
		// Clicking the passage itself picks up where you left off.
		on(
			document,
			"mousedown",
			(e) => {
				if (this.done || !this.paused) return;
				const hit = this.passage.sources.some(
					(s) => s && (e.target as Node | null)?.contains?.(s.node),
				);
				if (hit) {
					e.preventDefault();
					this.resume();
				}
			},
			{ capture: true },
		);
		on(window, "resize", () => this.render());
	}

	private resume() {
		this.overlay.hidePill();
		this.focus();
		this.render();
	}

	private apply(next: EngineState) {
		if (next === this.state) return;
		this.state = next;
		this.lastKeyAt = Date.now();
		this.overlay.hidePill();
		this.render();
		this.scrollIntoView(false);
		if (next.finishedAt !== null) this.finish();
	}

	/** Colours typed letters and moves the caret. */
	private render() {
		if (supported()) paint(this.passage.sources, this.state);
		this.placeCaret(true);
	}

	private placeCaret(force: boolean) {
		const index = caretPosition(this.state);
		const rect = this.done ? null : this.rectAt(index);
		const idle = Date.now() - this.lastKeyAt > 600;
		const key = rect
			? `${rect.left}|${rect.top}|${rect.height}|${idle}|${this.paused}`
			: "none";
		if (!force && key === this.lastCaret) return;
		this.lastCaret = key;
		this.overlay.placeCaret(rect, idle, this.paused);
	}

	/** Keeps the caret and card on the text through scrolling and reflow. */
	private loop() {
		const tick = () => {
			// The page re-rendered the text (common in web apps): stop cleanly
			// rather than keep counting keys against text that's gone.
			if (
				!this.done &&
				!this.passage.sources.some((s) => s?.node.isConnected)
			) {
				this.stop();
				this.opts.onGone?.();
				return;
			}
			this.placeCaret(false);
			if (this.done)
				this.overlay.placeCard(this.lastLineRect(), this.blockRect());
			this.frame = requestAnimationFrame(tick);
		};
		this.frame = requestAnimationFrame(tick);
	}

	/** Where test character `index` is drawn (or just after the last one). */
	private rectAt(index: number): Rect | null {
		const { sources } = this.passage;
		const at = (i: number, after: boolean): Rect | null => {
			const source = sources[i];
			if (!source) return null;
			const r = rectOf(source);
			if (!r) return null;
			return after
				? { left: r.left + r.width, top: r.top, width: 0, height: r.height }
				: r;
		};
		if (index >= sources.length) return at(sources.length - 1, true);
		// Added spaces (between blocks) and spaces at a line end have no
		// useful box: sit after the previous letter instead.
		const own = at(index, false);
		if (own && own.width > 0) return own;
		for (let i = index - 1; i >= 0; i--) {
			const prev = at(i, true);
			if (prev) return prev;
		}
		return own ?? at(index + 1, false);
	}

	private lastLineRect(): Rect | null {
		const { sources } = this.passage;
		for (let i = sources.length - 1; i >= 0; i--) {
			const s = sources[i];
			if (s) {
				const r = rectOf(s);
				if (r) return r;
			}
		}
		return null;
	}

	/** The box of the block (paragraph) the passage ends in. */
	private blockRect(): Rect | null {
		const last = [...this.passage.sources].reverse().find(Boolean);
		const block = last ? blockOf(last.node) : null;
		if (!block) return null;
		const r = block.getBoundingClientRect();
		return { left: r.left, top: r.top, width: r.width, height: r.height };
	}

	/** Scrolls when the caret nears the edge of the screen. */
	private scrollIntoView(first: boolean) {
		const rect = this.rectAt(caretPosition(this.state));
		if (!rect) return;
		const margin = Math.min(140, innerHeight * 0.2);
		if (rect.top >= margin && rect.top + rect.height <= innerHeight - margin)
			return;
		const source =
			this.passage.sources[caretPosition(this.state)] ??
			this.passage.sources.find(Boolean);
		const target = source?.node.parentElement;
		if (!target) return;
		const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
		target.scrollIntoView({
			block: first ? "center" : "nearest",
			inline: "nearest",
			behavior: smooth ? "smooth" : "auto",
		});
		if (!first && rect.top + rect.height > innerHeight - margin) {
			window.scrollBy({
				top: innerHeight * 0.3,
				behavior: smooth ? "smooth" : "auto",
			});
		}
	}

	private finish() {
		const { state } = this;
		if (state.startedAt === null || state.finishedAt === null) return;
		this.done = true;
		const metrics = computeMetrics({
			words: state.words,
			keystrokes: state.keystrokes,
			startedAt: state.startedAt,
			durationMs: Math.max(1, state.finishedAt - state.startedAt),
		});
		const mistakes = metrics.chars.incorrect + metrics.chars.corrected;
		const { keyStats, bigramStats } = statMaps(metrics);
		const result: PageResult = {
			id: newId(),
			at: Date.now(),
			source: "page",
			wpm: metrics.wpm,
			rawWpm: metrics.rawWpm,
			accuracy: metrics.accuracy,
			durationMs: metrics.durationMs,
			chars: Array.from(this.passage.text).length,
			mistakes,
			site: location.hostname || null,
			keyStats,
			bigramStats,
			synced: false,
		};
		void addResult(result).catch(() => {});
		this.overlay.hidePill();
		this.overlay.input.blur();
		this.showResult(result);
	}

	private showResult(r: PageResult) {
		const next = this.opts.next(this.passage);
		const close = el("button", {
			className: "icon close",
			text: "×",
			attrs: { "aria-label": "Close" },
		});
		const again = el("button", { className: "ghost", text: "Again" });
		const primary = next
			? el("button", { className: "primary" }, [
					"Next paragraph",
					el("span", { className: "hint", text: "⏎" }),
				])
			: el("button", { className: "primary", text: "Done" });
		const secs = r.durationMs / 1000;
		const card = el(
			"div",
			{
				className: "card",
				attrs: { role: "dialog", "aria-label": "Your result", tabindex: "-1" },
			},
			[
				el("div", { className: "top" }, [
					el("div", { className: "speed" }, [
						el("span", { className: "wpm", text: String(Math.round(r.wpm)) }),
						el("span", { className: "unit", text: "wpm" }),
					]),
					close,
				]),
				el("dl", { className: "facts" }, [
					fact("accuracy", `${Math.round(r.accuracy)}%`),
					fact(
						"time",
						secs < 60
							? `${secs.toFixed(1)}s`
							: `${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s`,
					),
					fact("mistakes", String(r.mistakes)),
				]),
				el("p", {
					className: "note",
					text: next
						? `${r.chars} characters. Saved in Keys.`
						: `${r.chars} characters. That's the end of this page.`,
				}),
				el("div", { className: "actions" }, [primary, again]),
			],
		);
		const goNext = () => {
			if (!next) return this.stop();
			this.restart(next);
		};
		primary.addEventListener("click", goNext);
		again.addEventListener("click", () => this.restart(this.passage));
		close.addEventListener("click", () => this.stop());
		card.addEventListener("keydown", (e) => {
			e.stopPropagation();
			if (e.key === "Escape") {
				e.preventDefault();
				this.stop();
			} else if (e.key === "Enter" && e.target === card) {
				e.preventDefault();
				goNext();
			}
		});
		this.overlay.showCard(card);
		this.overlay.placeCard(this.lastLineRect(), this.blockRect());
		card.focus({ preventScroll: true });
	}

	private restart(passage: Passage) {
		this.overlay.hideCard();
		this.passage = passage;
		this.state = createEngine(passage.text.split(" "));
		this.done = false;
		this.lastCaret = "";
		this.render();
		this.focus();
		this.scrollIntoView(true);
	}
}

/**
 * A random id. crypto.randomUUID only exists on https pages, and people
 * type on plain http pages too.
 */
function newId() {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fact(label: string, value: string) {
	return el("div", {}, [el("dt", { text: label }), el("dd", { text: value })]);
}

function rectOf(source: NonNullable<Source>): Rect | null {
	if (!source.node.isConnected) return null;
	const range = document.createRange();
	range.setStart(source.node, source.start);
	range.setEnd(source.node, source.end);
	const rects = range.getClientRects();
	const r = rects[0] ?? range.getBoundingClientRect();
	if (!r || (r.width === 0 && r.height === 0)) return null;
	return { left: r.left, top: r.top, width: r.width, height: r.height };
}

/** Sets the three highlights from the engine state, merging neighbours. */
function paint(sources: Source[], state: EngineState) {
	const status: string[] = [];
	for (const word of state.words) {
		for (const letter of word.letters) status.push(letter.status ?? "pending");
	}
	const groups: Record<keyof typeof HL, Range[]> = {
		pending: [],
		correct: [],
		incorrect: [],
	};
	let open: {
		kind: keyof typeof HL;
		node: Text;
		start: number;
		end: number;
	} | null = null;
	const close = () => {
		if (!open) return;
		const range = new Range();
		range.setStart(open.node, open.start);
		range.setEnd(open.node, open.end);
		groups[open.kind].push(range);
		open = null;
	};
	sources.forEach((source, i) => {
		if (!source || !source.node.isConnected) return;
		const s = status[i];
		const kind: keyof typeof HL =
			s === "correct" ? "correct" : s === "incorrect" ? "incorrect" : "pending";
		if (
			open &&
			open.kind === kind &&
			open.node === source.node &&
			open.end >= source.start
		) {
			open.end = Math.max(open.end, source.end);
			return;
		}
		close();
		open = { kind, node: source.node, start: source.start, end: source.end };
	});
	close();
	for (const kind of Object.keys(HL) as (keyof typeof HL)[]) {
		CSS.highlights.set(HL[kind], new Highlight(...groups[kind]));
	}
}
