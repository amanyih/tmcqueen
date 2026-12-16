import type { PracticeMetrics } from "../engine/metrics";

/** key → [attempts, misses, latencySum, latencyCount] (the API's format). */
export type StatMap = Record<string, [number, number, number, number]>;

type Counts = {
	attempts: number;
	misses: number;
	latencySum: number;
	latencyCount: number;
};

function toMap<T extends Counts>(
	rows: T[],
	key: (row: T) => string,
	limit: number,
): StatMap {
	const map: StatMap = {};
	for (const row of [...rows]
		.sort((a, b) => b.attempts - a.attempts)
		.slice(0, limit)) {
		map[key(row)] = [
			row.attempts,
			row.misses,
			Math.round(row.latencySum),
			row.latencyCount,
		];
	}
	return map;
}

/** This test's per-key and per-letter-pair counts, sized for the API. */
export function statMaps(metrics: PracticeMetrics) {
	return {
		keyStats: toMap(metrics.keys, (k) => k.key, 200),
		bigramStats: toMap(metrics.bigrams, (b) => b.bigram, 600),
	};
}

/** Adds `extra` into `base` (both StatMaps). */
export function mergeMaps(base: StatMap, extra: StatMap): StatMap {
	const out: StatMap = { ...base };
	for (const [key, v] of Object.entries(extra)) {
		const cur = out[key] ?? [0, 0, 0, 0];
		out[key] = [cur[0] + v[0], cur[1] + v[1], cur[2] + v[2], cur[3] + v[3]];
	}
	return out;
}

/** A row of GET /stats/me/keys or /bigrams. */
export type ServerStatRow = {
	key: string;
	attempts: number;
	misses: number;
	latencySum: number;
	latencyCount: number;
	/** From recent typing (older tests count less). */
	errorRate: number;
	avgLatency: number | null;
};

/**
 * Counts as the model expects them: everything typed (how sure it can be),
 * with misses and time scaled to the server's recency-weighted rates.
 */
export const fromServerRows = (rows: ServerStatRow[]): StatMap =>
	Object.fromEntries(
		rows.map((r) => [
			r.key,
			[
				r.attempts,
				r.errorRate * r.attempts,
				r.avgLatency === null ? 0 : r.avgLatency * r.latencyCount,
				r.avgLatency === null ? 0 : r.latencyCount,
			],
		]),
	);
