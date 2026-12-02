import { browser } from "wxt/browser";
import type { StatMap } from "@/features/practice/lib/key-stat-maps";

/** One finished stretch of typing, kept in the extension. */
export type PageResult = {
	id: string;
	at: number;
	/** "page": text on a website; "test": a popup test (phase 2). */
	source: "page" | "test";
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
};

export const DEFAULT_SETTINGS: Settings = {
	chip: true,
	quietSites: [],
	accent: "lightning-mcqueen",
};

const RESULTS = "results";
const SETTINGS = "settings";
const KEEP = 300;

export async function getSettings(): Promise<Settings> {
	const got = await browser.storage.local.get(SETTINGS);
	const stored = got[SETTINGS] as Partial<Settings> | undefined;
	return {
		...DEFAULT_SETTINGS,
		...(stored && typeof stored === "object" ? stored : {}),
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
}
