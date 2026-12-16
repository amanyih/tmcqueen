"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useDailyStreak } from "@/features/practice/hooks/use-daily-streak";
import { DAILY_PLAY_HREF } from "@/features/shared/components/daily-streak-button";

/** Set once a visit has been sent to the daily, so it happens once a visit. */
export const DAILY_NUDGED_KEY = "keys:daily-nudged";

const CRAWLER = /bot|crawl|spider|slurp|preview|lighthouse/i;

/**
 * Opening the site with today's daily still to play takes you straight to
 * it, once per visit (browser tab): coming back to the home page later in
 * the visit shows it as usual. Crawlers always get the home page.
 */
export function useDailyNudge() {
	const router = useRouter();
	const { streak, ready } = useDailyStreak();
	useEffect(() => {
		if (!ready || streak.playedToday) return;
		if (CRAWLER.test(navigator.userAgent)) return;
		try {
			if (sessionStorage.getItem(DAILY_NUDGED_KEY)) return;
			sessionStorage.setItem(DAILY_NUDGED_KEY, "1");
		} catch {
			// Without storage we can't tell a first load from a return: stay.
			return;
		}
		router.replace(DAILY_PLAY_HREF);
	}, [ready, streak.playedToday, router]);
}
