"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { get } from "@/lib/api-client";
import { useAuthStore } from "@/store";
import { localDailyDays, type Streak, streakOf } from "../lib/daily-streak";

export const DAILY_PLAYED_EVENT = "keys:daily-played";
export const dailyStreakKey = ["daily", "streak"];

/**
 * Your daily streak: from your account when signed in (every device), from
 * this device otherwise. `synced` says which.
 */
export function useDailyStreak(): { streak: Streak; synced: boolean } {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const server = useQuery({
		queryKey: dailyStreakKey,
		queryFn: () => get<Streak>("/daily/streak/me"),
		enabled: signedIn,
	});
	const [local, setLocal] = useState<Streak>({
		current: 0,
		best: 0,
		playedToday: false,
	});
	useEffect(() => {
		const read = () => setLocal(streakOf(localDailyDays()));
		read();
		window.addEventListener(DAILY_PLAYED_EVENT, read);
		return () => window.removeEventListener(DAILY_PLAYED_EVENT, read);
	}, []);
	return signedIn && server.data
		? { streak: server.data, synced: true }
		: { streak: local, synced: false };
}
