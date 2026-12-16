import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { link, sync } from "@/extension/lib/account";

export type AccountMessage =
	| { type: "keys:sync" }
	| { type: "keys:link"; token: string };

const MENU = "keys-type-selection";

/** Asks the page to start typing; pages Keys can't run on are ignored. */
async function start(tabId: number | undefined, from: "menu" | "shortcut") {
	if (tabId === undefined) return;
	try {
		await browser.tabs.sendMessage(tabId, { type: "keys:start", from });
	} catch {
		// Browser pages and the web store don't run extensions.
	}
}

export default defineBackground(() => {
	browser.runtime.onInstalled.addListener(() => {
		browser.contextMenus.create({
			id: MENU,
			title: "Type this with Keys",
			contexts: ["selection"],
		});
	});
	// Results typed in pages and the popup, and links made on the Keys site.
	browser.runtime.onMessage.addListener(
		(message: unknown, _sender, sendResponse: (answer: unknown) => void) => {
			const m = message as AccountMessage;
			if (m?.type === "keys:sync") {
				void sync().catch(() => {});
				return;
			}
			if (m?.type === "keys:link" && typeof m.token === "string") {
				void link(m.token).then(
					(account) =>
						sendResponse({ ok: true, displayName: account.displayName }),
					(error: Error) => sendResponse({ ok: false, error: error.message }),
				);
				// Answer comes later.
				return true;
			}
		},
	);
	void sync().catch(() => {});
	browser.contextMenus.onClicked.addListener((info, tab) => {
		if (info.menuItemId === MENU) void start(tab?.id, "menu");
	});
	browser.commands.onCommand.addListener(async (command, tab) => {
		if (command !== "type-selection") return;
		const target =
			tab ??
			(await browser.tabs.query({ active: true, currentWindow: true }))[0];
		void start(target?.id, "shortcut");
	});
});
