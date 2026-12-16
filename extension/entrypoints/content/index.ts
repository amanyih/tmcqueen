import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { SITE } from "@/extension/lib/account";
import { el, Overlay } from "@/extension/lib/overlay";
import {
	isTyping,
	pickRange,
	startTyping,
	trackPointer,
} from "@/extension/lib/start";
import { getSettings } from "@/extension/lib/store";
import { pageMode } from "@/extension/lib/theme";

export type StartMessage = { type: "keys:start"; from: "menu" | "shortcut" };

export default defineContentScript({
	matches: ["<all_urls>"],
	runAt: "document_idle",
	main() {
		trackPointer();
		browser.runtime.onMessage.addListener((message: unknown) => {
			const m = message as StartMessage;
			if (m?.type !== "keys:start") return;
			void startTyping(pickRange(), () => notice("gone")).then((outcome) => {
				if (outcome !== "started") notice(outcome);
			});
		});
		setupChip();
		if (location.origin === SITE) listenForLink();
	},
});

/**
 * Only on the Keys site's own pages: its link page hands this browser a
 * token. "keys:ping" asks whether the extension is here; "keys:link"
 * carries the token, and the answer says whether linking worked.
 */
function listenForLink() {
	const reply = (data: object) => window.postMessage(data, SITE);
	addEventListener("message", (event: MessageEvent) => {
		if (event.source !== window || event.origin !== SITE) return;
		const data = event.data as { type?: string; token?: unknown };
		if (data?.type === "keys:ping") {
			reply({ type: "keys:here" });
			return;
		}
		if (data?.type !== "keys:link" || typeof data.token !== "string") return;
		void browser.runtime
			.sendMessage({ type: "keys:link", token: data.token })
			.then(
				(answer) => reply({ type: "keys:linked", ...(answer as object) }),
				() =>
					reply({
						type: "keys:linked",
						ok: false,
						error: "The extension didn't answer.",
					}),
			);
	});
	reply({ type: "keys:here" });
}

/** A short note when nothing could start (e.g. too little text). */
function notice(outcome: string) {
	const text =
		outcome === "too-short"
			? "Select a sentence or more to type it."
			: outcome === "gone"
				? "The page changed the text, so typing stopped."
				: outcome === "unsupported"
					? "This browser can't highlight text in place yet."
					: "Select some text, or point at a paragraph, then try again.";
	const overlay = new Overlay();
	overlay.mount(pageMode(document.body), "lightning-mcqueen");
	const x = Math.min(innerWidth - 280, Math.max(12, innerWidth / 2 - 140));
	overlay.showPill({ left: x, top: 56, width: 0, height: 0 }, [text], {
		ms: 2600,
	});
	setTimeout(() => overlay.unmount(), 3000);
}

/**
 * The "Type this" button next to a selection. It appears only after a
 * mouse selection of a sentence or more, outside text fields, and goes away
 * on the next click, key, scroll or selection change.
 */
function setupChip() {
	let overlay: Overlay | null = null;
	let chip: HTMLButtonElement | null = null;
	let saved: Range | null = null;
	let timer = 0;

	const hide = () => {
		window.clearTimeout(timer);
		chip?.classList.remove("show");
		const gone = overlay;
		overlay = null;
		chip = null;
		if (gone) setTimeout(() => gone.unmount(), 150);
	};

	const show = async () => {
		if (isTyping()) return;
		const selection = getSelection();
		if (!selection || selection.isCollapsed || selection.rangeCount === 0)
			return;
		const text = selection.toString().trim();
		if (text.length < 12 || !/\s/.test(text)) return;
		const anchor = selection.anchorNode;
		const anchorEl =
			anchor?.nodeType === Node.ELEMENT_NODE
				? (anchor as Element)
				: anchor?.parentElement;
		if (
			anchorEl?.closest(
				"input, textarea, [contenteditable=''], [contenteditable='true'], [data-keys-ui]",
			)
		)
			return;
		const settings = await getSettings();
		if (!settings.chip || settings.quietSites.includes(location.hostname))
			return;

		const range = selection.getRangeAt(0);
		const rects = [...range.getClientRects()].filter((r) => r.width > 0);
		const first = rects[0];
		const last = rects[rects.length - 1];
		if (!first || !last) return;
		saved = range.cloneRange();

		hide();
		overlay = new Overlay();
		overlay.mount(pageMode(anchorEl ?? document.body), settings.accent);
		chip = el(
			"button",
			{
				className: "chip",
				attrs: { "aria-label": "Type this text with Keys" },
			},
			[el("span", { className: "mark", text: "K" }), "Type this"],
		);
		// Above the selection (text already read), or below it at the top
		// of the screen, so it never covers the next line.
		const above = first.top - 36;
		const left = Math.min(innerWidth - 110, first.left);
		const top =
			above >= 8 ? above : Math.min(innerHeight - 36, last.bottom + 8);
		chip.style.left = `${Math.max(8, left)}px`;
		chip.style.top = `${Math.max(8, top)}px`;
		// Keep the selection when the button is pressed.
		chip.addEventListener("mousedown", (e) => {
			e.preventDefault();
			e.stopPropagation();
		});
		chip.addEventListener("click", (e) => {
			e.stopPropagation();
			const range = saved;
			hide();
			void startTyping(range, () => notice("gone")).then((outcome) => {
				if (outcome !== "started") notice(outcome);
			});
		});
		overlay.layer.append(chip);
		requestAnimationFrame(() => chip?.classList.add("show"));
	};

	addEventListener(
		"mouseup",
		(e) => {
			if ((e.target as Element | null)?.closest?.("[data-keys-ui]")) return;
			window.clearTimeout(timer);
			timer = window.setTimeout(() => void show(), 180);
		},
		{ capture: true },
	);
	addEventListener(
		"mousedown",
		(e) => {
			if ((e.target as Element | null)?.closest?.("[data-keys-ui]")) return;
			hide();
		},
		{ capture: true },
	);
	addEventListener("keydown", () => hide(), { capture: true });
	addEventListener("scroll", () => hide(), { capture: true, passive: true });
	document.addEventListener("selectionchange", () => {
		if (chip && getSelection()?.isCollapsed) hide();
	});
}
