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
 * this device otherwise. `synced` says which; `ready` is false until it's
 * known whether today's daily is done (session checked, account streak
 * fetched).
 */
export function useDailyStreak(): {
	streak: Streak;
	synced: boolean;
	ready: boolean;
} {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const authLoading = useAuthStore((s) => s.isLoading);
	const server = useQuery({
		queryKey: dailyStreakKey,
		queryFn: () => get<Streak>("/daily/streak/me"),
		enabled: signedIn,
	});
	const [read, setRead] = useState(false);
	const [local, setLocal] = useState<Streak>({
		current: 0,
		best: 0,
		playedToday: false,
	});
	useEffect(() => {
		const load = () => {
			setLocal(streakOf(localDailyDays()));
			setRead(true);
		};
		load();
		window.addEventListener(DAILY_PLAYED_EVENT, load);
		return () => window.removeEventListener(DAILY_PLAYED_EVENT, load);
	}, []);
	// Signed in, the account decides (an error falls back to this device).
	const ready =
		read && !authLoading && (!signedIn || !server.isPending || server.isError);
	return signedIn && server.data
		? { streak: server.data, synced: true, ready }
		: { streak: local, synced: false, ready };
}
