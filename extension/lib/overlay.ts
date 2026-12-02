import { browser } from "wxt/browser";
import { type Mode, themeVars } from "./theme";

/**
 * Everything Keys draws on a page lives in one shadow root, fixed over the
 * viewport and click-through except for its own controls, so the page's
 * styles can't reach it and it can't reach the page. Only the letter
 * colouring (CSS Highlight API) and its font need a small style element in
 * the page itself.
 */

export const HL = {
	pending: "keys-ext-pending",
	correct: "keys-ext-correct",
	incorrect: "keys-ext-incorrect",
} as const;

/*
 * Styles go in through constructed stylesheets, never <style> elements: the
 * page's DOM is left alone, and a strict Content-Security-Policy (which can
 * block inline styles) doesn't apply to them.
 */
let fontSheet: CSSStyleSheet | null = null;
let pageSheet: CSSStyleSheet | null = null;

function adopt(sheet: CSSStyleSheet) {
	if (!document.adoptedStyleSheets.includes(sheet)) {
		document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
	}
}

function drop(sheet: CSSStyleSheet | null) {
	if (!sheet) return;
	document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
		(s) => s !== sheet,
	);
}

/** The site's fonts, for everything Keys draws (fonts can't be declared in a shadow root). */
export function ensureFonts() {
	if (fontSheet) return adopt(fontSheet);
	const url = (file: string) =>
		browser.runtime.getURL(`/fonts/${file}` as never);
	fontSheet = new CSSStyleSheet();
	fontSheet.replaceSync(`
@font-face { font-family: "Keys Geist"; src: url("${url("Geist-Variable.woff2")}") format("woff2"); font-weight: 100 900; font-display: swap; }
@font-face { font-family: "Keys Geist Mono"; src: url("${url("GeistMono-Variable.woff2")}") format("woff2"); font-weight: 100 900; font-display: swap; }
`);
	adopt(fontSheet);
}

/** Letter colours, on the page while Keys is active. */
export function installPageStyle(mode: Mode, accent: string) {
	const vars = themeVars(mode, accent);
	const a = vars["--k-accent"];
	const e = vars["--k-error"];
	pageSheet ??= new CSSStyleSheet();
	pageSheet.replaceSync(`
::highlight(${HL.pending}) { text-decoration: underline dotted hsl(${a} / 0.45); text-decoration-thickness: 1px; text-underline-offset: 0.22em; }
::highlight(${HL.correct}) { background-color: hsl(${a} / ${mode === "dark" ? 0.24 : 0.14}); }
::highlight(${HL.incorrect}) { background-color: hsl(${e} / 0.2); color: hsl(${e}); text-decoration: underline wavy hsl(${e}); text-decoration-thickness: 1px; text-underline-offset: 0.2em; }
`);
	adopt(pageSheet);
}

export function removePageStyle() {
	drop(pageSheet);
}

let layerSheet: CSSStyleSheet | null = null;

const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.layer {
	position: fixed; inset: 0; pointer-events: none; z-index: 2147483646;
	font-family: "Keys Geist", ui-sans-serif, system-ui, sans-serif;
	color: hsl(var(--k-foreground)); -webkit-font-smoothing: antialiased;
}
.caret {
	position: fixed; left: 0; top: 0; width: 2px; border-radius: 2px;
	background: hsl(var(--k-accent)); opacity: 0;
	transition: transform 70ms linear, height 70ms linear, opacity 120ms;
	will-change: transform;
}
.caret.on { opacity: 1; }
.caret.idle { animation: blink 1s steps(1) infinite; }
.caret.paused { background: hsl(var(--k-subtle)); animation: none; }
@keyframes blink { 50% { opacity: 0; } }
.input {
	position: fixed; left: 0; top: 0; width: 1px; height: 1px; opacity: 0;
	border: 0; padding: 0; margin: 0; resize: none; overflow: hidden;
	font-size: 16px; pointer-events: none; caret-color: transparent;
}
.pill {
	position: fixed; left: 0; top: 0; display: flex; align-items: center; gap: 8px;
	padding: 5px 6px 5px 12px; border-radius: 999px; font-size: 12px; line-height: 1;
	background: hsl(var(--k-card)); color: hsl(var(--k-muted));
	border: 1px solid hsl(var(--k-border));
	box-shadow: 0 6px 24px -8px rgb(0 0 0 / 0.25);
	opacity: 0; transform: translateY(4px); transition: opacity 160ms, transform 160ms;
	white-space: nowrap;
}
.pill.show { opacity: 1; transform: none; pointer-events: auto; }
.pill.plain { padding-right: 12px; }
kbd {
	font-family: "Keys Geist Mono", ui-monospace, monospace; font-size: 11px;
	border: 1px solid hsl(var(--k-border)); border-radius: 4px; padding: 1px 4px;
	color: hsl(var(--k-foreground));
}
button {
	all: unset; box-sizing: border-box; cursor: pointer; font: inherit;
	display: inline-flex; align-items: center; justify-content: center; gap: 6px;
	border-radius: 8px; transition: background-color 120ms, color 120ms, border-color 120ms;
}
button:focus-visible { outline: 2px solid hsl(var(--k-accent)); outline-offset: 2px; }
.primary { background: hsl(var(--k-accent)); color: hsl(var(--k-card)); padding: 0 12px; height: 32px; font-weight: 600; font-size: 13px; }
.primary:hover { filter: brightness(1.08); }
.ghost { color: hsl(var(--k-muted)); padding: 0 10px; height: 32px; font-size: 13px; border: 1px solid hsl(var(--k-border)); }
.ghost:hover { color: hsl(var(--k-foreground)); border-color: hsl(var(--k-subtle)); }
.icon { width: 32px; height: 32px; color: hsl(var(--k-subtle)); font-size: 16px; }
.icon:hover { color: hsl(var(--k-foreground)); background: hsl(var(--k-border) / 0.6); }
.pill button { height: 22px; padding: 0 9px; border-radius: 999px; font-size: 12px; font-weight: 600; background: hsl(var(--k-accent)); color: hsl(var(--k-card)); }
.card {
	position: fixed; left: 0; top: 0; width: 304px; max-width: calc(100vw - 24px);
	padding: 16px; border-radius: 16px; pointer-events: auto;
	background: hsl(var(--k-card)); border: 1px solid hsl(var(--k-border));
	box-shadow: 0 18px 48px -16px rgb(0 0 0 / 0.35);
	opacity: 0; transform: translateY(6px) scale(0.98);
	transition: opacity 180ms ease-out, transform 180ms ease-out;
}
.card.show { opacity: 1; transform: none; }
.card:focus { outline: none; }
.top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.speed { display: flex; align-items: baseline; gap: 6px; }
.wpm { font-family: "Keys Geist Mono", ui-monospace, monospace; font-size: 40px; line-height: 1; letter-spacing: -0.03em; color: hsl(var(--k-foreground)); }
.unit { font-size: 13px; color: hsl(var(--k-muted)); }
.close { margin: -6px -6px 0 0; }
.facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0 0; }
.facts dt { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: hsl(var(--k-subtle)); }
.facts dd { margin: 2px 0 0; font-family: "Keys Geist Mono", ui-monospace, monospace; font-size: 17px; color: hsl(var(--k-foreground)); }
.note { margin: 12px 0 0; font-size: 12px; line-height: 1.4; color: hsl(var(--k-muted)); }
.actions { display: flex; gap: 8px; margin-top: 14px; }
.actions .primary { flex: 1; }
.hint { font-family: "Keys Geist Mono", ui-monospace, monospace; font-size: 11px; opacity: 0.8; }
.chip {
	position: fixed; left: 0; top: 0; pointer-events: auto;
	display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px 0 6px;
	border-radius: 999px; font-size: 12px; font-weight: 600;
	background: hsl(var(--k-card)); color: hsl(var(--k-foreground));
	border: 1px solid hsl(var(--k-border));
	box-shadow: 0 8px 24px -10px rgb(0 0 0 / 0.35);
	opacity: 0; transform: translateY(3px); transition: opacity 140ms, transform 140ms;
}
.chip.show { opacity: 1; transform: none; }
.chip:hover { border-color: hsl(var(--k-accent)); }
.mark {
	display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 5px;
	background: hsl(var(--k-accent)); color: hsl(var(--k-card));
	font-size: 11px; font-weight: 800; line-height: 1;
}
@media (prefers-reduced-motion: reduce) {
	.caret, .pill, .card, .chip { transition: none; }
	.caret.idle { animation: none; }
}
`;

export type Rect = { left: number; top: number; width: number; height: number };

export class Overlay {
	readonly host: HTMLElement;
	readonly layer: HTMLDivElement;
	readonly input: HTMLTextAreaElement;
	readonly caret: HTMLDivElement;
	private pill: HTMLDivElement;
	private card: HTMLDivElement | null = null;
	private pillTimer = 0;

	constructor() {
		this.host = document.createElement("keys-typing");
		this.host.setAttribute("data-keys-ui", "");
		const root = this.host.attachShadow({ mode: "closed" });
		layerSheet ??= new CSSStyleSheet();
		if (!layerSheet.cssRules.length) layerSheet.replaceSync(CSS);
		root.adoptedStyleSheets = [layerSheet];
		this.layer = document.createElement("div");
		this.layer.className = "layer";
		this.caret = document.createElement("div");
		this.caret.className = "caret";
		this.input = document.createElement("textarea");
		this.input.className = "input";
		this.input.setAttribute("aria-label", "Type the highlighted text");
		this.input.autocapitalize = "off";
		this.input.autocomplete = "off";
		this.input.spellcheck = false;
		this.input.setAttribute("autocorrect", "off");
		this.pill = document.createElement("div");
		this.pill.className = "pill";
		this.pill.setAttribute("role", "status");
		this.layer.append(this.caret, this.input, this.pill);
		root.append(this.layer);
	}

	mount(mode: Mode, accent: string) {
		ensureFonts();
		for (const [k, v] of Object.entries(themeVars(mode, accent))) {
			this.layer.style.setProperty(k, v);
		}
		if (!this.host.isConnected) document.documentElement.append(this.host);
	}

	unmount() {
		window.clearTimeout(this.pillTimer);
		this.host.remove();
	}

	/** Places the caret (and the hidden input, so IME popups appear there). */
	placeCaret(rect: Rect | null, idle: boolean, paused: boolean) {
		if (!rect) {
			this.caret.classList.remove("on");
			return;
		}
		const h = Math.max(12, rect.height * 0.86);
		const top = rect.top + (rect.height - h) / 2;
		this.caret.style.height = `${h}px`;
		this.caret.style.transform = `translate(${Math.round(rect.left - 1)}px, ${Math.round(top)}px)`;
		this.caret.classList.add("on");
		this.caret.classList.toggle("idle", idle && !paused);
		this.caret.classList.toggle("paused", paused);
		this.input.style.transform = `translate(${Math.round(rect.left)}px, ${Math.round(rect.top)}px)`;
	}

	/** A short note near `at`: text, and optionally a button. */
	showPill(
		at: Rect,
		content: (string | HTMLElement)[],
		{
			ms = 0,
			button,
		}: { ms?: number; button?: { label: string; onClick: () => void } } = {},
	) {
		window.clearTimeout(this.pillTimer);
		this.pill.replaceChildren(...content);
		this.pill.classList.toggle("plain", !button);
		if (button) {
			const b = document.createElement("button");
			b.textContent = button.label;
			b.addEventListener("mousedown", (e) => e.preventDefault());
			b.addEventListener("click", button.onClick);
			this.pill.append(b);
		}
		const top = at.top - 34 < 8 ? at.top + at.height + 8 : at.top - 34;
		this.pill.style.transform = "";
		this.pill.style.left = `${Math.max(8, Math.min(at.left, innerWidth - 260))}px`;
		this.pill.style.top = `${top}px`;
		this.pill.classList.add("show");
		if (ms) this.pillTimer = window.setTimeout(() => this.hidePill(), ms);
	}

	hidePill() {
		window.clearTimeout(this.pillTimer);
		this.pill.classList.remove("show");
	}

	/** The result card, under `anchor` (the passage's last line). */
	showCard(card: HTMLDivElement) {
		this.card?.remove();
		this.card = card;
		this.layer.append(card);
		requestAnimationFrame(() => card.classList.add("show"));
	}

	/**
	 * Puts the card beside the passage when the page has room in its margin,
	 * else in the bottom-right corner, so the text you'll type next is never
	 * covered.
	 */
	placeCard(last: Rect | null, block: Rect | null) {
		const card = this.card;
		if (!card) return;
		const w = card.offsetWidth || 304;
		const h = card.offsetHeight || 190;
		const gap = 20;
		let left: number;
		let top: number;
		const onScreen =
			last && last.top + last.height > 0 && last.top < innerHeight;
		if (
			onScreen &&
			last &&
			block &&
			innerWidth - (block.left + block.width) >= w + gap * 2
		) {
			left = block.left + block.width + gap;
			top = last.top + last.height - h;
		} else {
			left = innerWidth - w - gap;
			top = innerHeight - h - gap;
		}
		left = Math.max(12, Math.min(left, innerWidth - w - 12));
		top = Math.max(12, Math.min(top, innerHeight - h - 12));
		card.style.left = `${left}px`;
		card.style.top = `${top}px`;
	}

	hideCard() {
		this.card?.remove();
		this.card = null;
	}

	get hasCard() {
		return this.card !== null;
	}
}

/** Small DOM helper for the overlay's markup. */
export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	props: Partial<{
		className: string;
		text: string;
		attrs: Record<string, string>;
	}> = {},
	children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (props.className) node.className = props.className;
	if (props.text !== undefined) node.textContent = props.text;
	for (const [k, v] of Object.entries(props.attrs ?? {}))
		node.setAttribute(k, v);
	node.append(...children);
	return node;
}
