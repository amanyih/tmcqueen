import { cleanStats } from "../engine/smart-words";
import { mergeMaps, type StatMap } from "./key-stat-maps";

/**
 * Key stats collected while signed out, per language, so adaptive practice can
 * adapt for guests too. Merged into the account (then cleared) on sign-in.
 */
const PREFIX = "keys-weakness-";

export type LocalStats = { keyStats: StatMap; bigramStats: StatMap };

function storage(): Storage | null {
	try {
		return typeof window === "undefined" ? null : window.localStorage;
	} catch {
		return null;
	}
}

function top(map: StatMap, limit: number): StatMap {
	const entries = Object.entries(map);
	if (entries.length <= limit) return map;
	return Object.fromEntries(
		entries.sort((a, b) => b[1][0] - a[1][0]).slice(0, limit),
	);
}

export function readLocalStats(language: string): LocalStats {
	try {
		const raw = storage()?.getItem(PREFIX + language);
		if (raw) {
			const parsed = JSON.parse(raw) as Partial<LocalStats> | null;
			return {
				keyStats: cleanStats(parsed?.keyStats ?? {}),
				bigramStats: cleanStats(parsed?.bigramStats ?? {}),
			};
		}
	} catch {
		// corrupt: start over
	}
	return { keyStats: {}, bigramStats: {} };
}

export function addLocalStats(language: string, add: LocalStats) {
	const current = readLocalStats(language);
	// Keep within what the API accepts when merging on sign-in.
	const next = {
		keyStats: top(mergeMaps(current.keyStats, add.keyStats), 450),
		bigramStats: top(mergeMaps(current.bigramStats, add.bigramStats), 2500),
	};
	try {
		storage()?.setItem(PREFIX + language, JSON.stringify(next));
	} catch {
		// storage full or blocked
	}
}

/** Languages with locally stored stats. */
export function localStatLanguages(): string[] {
	const s = storage();
	if (!s) return [];
	const out: string[] = [];
	for (let i = 0; i < s.length; i++) {
		const key = s.key(i);
		if (key?.startsWith(PREFIX)) out.push(key.slice(PREFIX.length));
	}
	return out;
}

export function clearLocalStats(language: string) {
	try {
		storage()?.removeItem(PREFIX + language);
	} catch {
		// ignore
	}
}
