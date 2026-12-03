import type { PublicStats } from "@/features/landing/hooks/use-public-stats";
import type { RacePulse } from "@/features/race/types";
import { GRACE, LINUS, MARGARET, minutesFromNow, racer } from "./people";

/** GET /stats/public — the landing page's live numbers. */
export const publicStats = (overrides: Partial<PublicStats> = {}) =>
	({
		racers: 1425,
		testsCompleted: 75_610,
		racesFinished: 4_120,
		topWpm: 142.6,
		live: { racing: 3, open: 8, racersOnline: 17 },
		testsToday: 812,
		wordsTyped: 3_052_600,
		fastestToday: {
			userId: GRACE.id,
			username: GRACE.username,
			displayName: GRACE.displayName,
			wpm: 131,
		},
		avgAccuracyToday: 96.4,
		recentPbs: [
			{
				userId: GRACE.id,
				username: GRACE.username,
				displayName: GRACE.displayName,
				wpm: 131,
				at: minutesFromNow(-3),
			},
			{
				userId: LINUS.id,
				username: LINUS.username,
				displayName: LINUS.displayName,
				wpm: 97,
				at: minutesFromNow(-12),
			},
		],
		testsPerHour: Array.from({ length: 24 }, (_, h) => (h * 7) % 40),
		languages: 15,
		podium: [
			{
				userId: GRACE.id,
				username: GRACE.username,
				displayName: GRACE.displayName,
				avatar: "",
				wpm: 142.6,
			},
			{
				userId: LINUS.id,
				username: LINUS.username,
				displayName: LINUS.displayName,
				avatar: "",
				wpm: 128,
			},
			{
				userId: MARGARET.id,
				username: MARGARET.username,
				displayName: MARGARET.displayName,
				avatar: "",
				wpm: 119,
			},
		],
		...overrides,
	}) satisfies PublicStats;

/** GET /race/pulse — what's happening in races right now. */
export const racePulse = (overrides: Partial<RacePulse> = {}) =>
	({
		open: 8,
		racing: 2,
		racersOnline: 17,
		racesToday: 211,
		fastestToday: { wpm: 131.4, racer: racer(GRACE) },
		recent: [
			{
				raceId: "a1a1a1a1-0000-4000-8000-000000000001",
				name: "Copper Grand Prix",
				racers: 4,
				at: minutesFromNow(-2),
				winner: racer(GRACE),
				wpm: 118.6,
			},
			{
				raceId: "a1a1a1a1-0000-4000-8000-000000000002",
				name: "Desert Showdown",
				racers: 2,
				at: minutesFromNow(-9),
				winner: racer(LINUS),
				wpm: 96.2,
			},
		],
		...overrides,
	}) satisfies RacePulse;
