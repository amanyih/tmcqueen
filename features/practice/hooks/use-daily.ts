"use client";

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";

export type DailyEntry = {
	rank: number;
	userId: string;
	username: string;
	displayName: string;
	avatar: string;
	/** Total XP. */
	xp?: number;
	wpm: number;
	accuracy: number;
};

export type DailyToday = {
	id: string;
	date: string;
	language: string;
	text: string;
	words: number;
	endsAt: string;
	entrants: number;
	top: DailyEntry[];
	/** Signed in: your attempts today and your first run's place. */
	me: {
		attempts: number;
		rank: number | null;
		wpm: number | null;
		accuracy: number | null;
	} | null;
};

export const dailyKey = (language: string) => ["daily", language];

export function fetchDaily(language: string) {
	return get<DailyToday>(
		`/daily/today?language=${encodeURIComponent(language)}`,
	);
}

/** Today's challenge in a language, with its board and your place. */
export function useDaily(language: string, enabled = true) {
	return useQuery({
		queryKey: dailyKey(language),
		queryFn: () => fetchDaily(language),
		enabled,
		staleTime: 30_000,
	});
}
