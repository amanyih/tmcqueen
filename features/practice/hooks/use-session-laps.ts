"use client";

import { useCallback, useEffect, useState } from "react";
import type { PracticeMetrics } from "../engine/metrics";

export type Lap = {
	at: number;
	test: string;
	wpm: number;
	accuracy: number;
	keys: { key: string; attempts: number; misses: number }[];
};

const KEY = "tmq-session-laps";
const MAX = 50;

/** Laps typed in this browser tab, kept across reloads (sessionStorage). */
export function useSessionLaps() {
	const [laps, setLaps] = useState<Lap[]>([]);

	useEffect(() => {
		try {
			const raw = sessionStorage.getItem(KEY);
			if (raw) setLaps(JSON.parse(raw) as Lap[]);
		} catch {
			// unavailable or corrupt: start fresh
		}
	}, []);

	const add = useCallback((metrics: PracticeMetrics, test: string) => {
		setLaps((current) => {
			const next = [
				...current,
				{
					at: Date.now(),
					test,
					wpm: metrics.wpm,
					accuracy: metrics.accuracy,
					keys: metrics.keys.map(({ key, attempts, misses }) => ({
						key,
						attempts,
						misses,
					})),
				},
			].slice(-MAX);
			try {
				sessionStorage.setItem(KEY, JSON.stringify(next));
			} catch {
				// storage full or blocked
			}
			return next;
		});
	}, []);

	return { laps, add };
}

/** Keys missed most often across laps (by error rate, min 3 attempts). */
export function sessionWeakKeys(laps: Lap[], limit = 6) {
	const totals = new Map<string, { attempts: number; misses: number }>();
	for (const lap of laps) {
		for (const k of lap.keys) {
			const t = totals.get(k.key) ?? { attempts: 0, misses: 0 };
			t.attempts += k.attempts;
			t.misses += k.misses;
			totals.set(k.key, t);
		}
	}
	return [...totals]
		.filter(([, t]) => t.misses > 0 && t.attempts >= 3)
		.map(([key, t]) => ({ key, rate: t.misses / t.attempts, ...t }))
		.sort((a, b) => b.rate - a.rate || b.misses - a.misses)
		.slice(0, limit);
}
