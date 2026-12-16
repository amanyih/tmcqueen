import { browser } from "wxt/browser";
import type { StatMap } from "@/features/practice/lib/key-stat-maps";
import { DEFAULT_TEST, type TestPrefs } from "./test-prefs";

/** One finished stretch of typing, kept in the extension. */
export type PageResult = {
	id: string;
	at: number;
	/** "page": text on a website; "test": a test in the popup. */
	source: "page" | "test";
	/** Popup tests: what kind of test (e.g. "30s", "Adaptive", "Home row"). */
	label?: string;
	/** Popup tests: the language typed. */
	language?: string;
	wpm: number;
	rawWpm: number;
	accuracy: number;
	durationMs: number;
	chars: number;
	mistakes: number;
	/** Where it was typed (hostname only, never the full address). */
	site: string | null;
	keyStats: StatMap;
	bigramStats: StatMap;
	/** Sent to the account (phase 3). */
	synced: boolean;
};

export type Settings = {
	/** The "Type this" button next to a selection. */
	chip: boolean;
	/** Sites where the button never shows. */
	quietSites: string[];
	/** The site's colour scheme id (see theme.ts). */
	accent: string;
	/** The popup test's last setup. */
	test: TestPrefs;
};

export const DEFAULT_SETTINGS: Settings = {
	chip: true,
	quietSites: [],
	accent: "lightning-mcqueen",
	test: DEFAULT_TEST,
};

export const RESULTS = "results";
const SETTINGS = "settings";
const KEEP = 300;

export async function getSettings(): Promise<Settings> {
	const got = await browser.storage.local.get(SETTINGS);
	const stored = got[SETTINGS] as Partial<Settings> | undefined;
	const safe = stored && typeof stored === "object" ? stored : {};
	return {
		...DEFAULT_SETTINGS,
		...safe,
		test: { ...DEFAULT_TEST, ...(safe.test ?? {}) },
	};
}

export async function setSettings(update: Partial<Settings>) {
	const next = { ...(await getSettings()), ...update };
	await browser.storage.local.set({ [SETTINGS]: next });
	return next;
}

export async function getResults(): Promise<PageResult[]> {
	const got = await browser.storage.local.get(RESULTS);
	const list = got[RESULTS];
	return Array.isArray(list) ? (list as PageResult[]) : [];
}

export async function addResult(result: PageResult) {
	const list = await getResults();
	list.unshift(result);
	await browser.storage.local.set({ [RESULTS]: list.slice(0, KEEP) });
	// The background sends it to the account, if this browser is linked.
	await browser.runtime.sendMessage({ type: "keys:sync" }).catch(() => {});
}
