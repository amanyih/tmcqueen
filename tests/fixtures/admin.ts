import type {
	Overview,
	Practice,
	Races,
	Retention,
	System,
} from "@/features/admin/types";
import { LINUS, minutesFromNow } from "./people";

type FeedbackStatus = "new" | "seen" | "done";

/** GET /feedback?status=… — admin inbox rows. */
export function feedbackItems(status: FeedbackStatus = "new") {
	return [
		{
			id: "fb000000-0000-4000-8000-000000000001",
			kind: "bug" as const,
			message: "The race countdown froze at 2 on my phone.",
			page: "/typing/race/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
			email: "linus@example.test",
			userAgent: "Mozilla/5.0 (Android 14)",
			status,
			createdAt: minutesFromNow(-30),
			User: {
				username: LINUS.username,
				UserData: { displayName: LINUS.displayName },
			},
		},
		{
			id: "fb000000-0000-4000-8000-000000000002",
			kind: "idea" as const,
			message: "Could we have a Dvorak leaderboard?",
			page: "/leaderboard",
			email: null,
			userAgent: null,
			status,
			createdAt: minutesFromNow(-600),
			User: null,
		},
	];
}

/** GET /growth/weekly — oldest first. */
export function growthWeeks() {
	return [
		{
			week: "2026-11-16",
			racesCreated: 40,
			linkArrivals: 22,
			arrivalsPerRace: 0.55,
			rematches: 12,
			challenges: 4,
			shares: 9,
			guestsSignedUp: 3,
		},
		{
			week: "2026-11-23",
			racesCreated: 52,
			linkArrivals: 61,
			arrivalsPerRace: 1.17,
			rematches: 18,
			challenges: 7,
			shares: 15,
			guestsSignedUp: 6,
		},
	];
}

const dayList = (n = 31) =>
	Array.from({ length: n }, (_, i) => {
		const d = new Date(Date.now() - (n - 1 - i) * 86_400_000);
		return d.toISOString().slice(0, 10);
	});

/** GET /admin/overview */
export function adminOverview(): Overview {
	return {
		people: {
			accounts: 1284,
			guests: 3410,
			verifiedShare: 0.82,
			newThisWeek: 64,
			newLastWeek: 51,
		},
		active: {
			yesterday: 212,
			dailyAverage: 198.4,
			weekly: 640,
			monthly: 905,
			stickiness: 0.219,
		},
		week: {
			tests: 4210,
			testsBefore: 3890,
			races: 388,
			racesBefore: 402,
			signups: 64,
			signupsBefore: 51,
		},
		days: dayList().map((date, i) => ({
			date,
			active: 150 + (i % 7) * 12,
			activeAccounts: 90 + (i % 7) * 8,
			tests: 500 + (i % 5) * 40,
			races: 50 + (i % 3) * 5,
			signups: 6 + (i % 4),
		})),
	};
}

/** GET /admin/retention */
export function adminRetention(): Retention {
	return {
		minGroup: 5,
		cohorts: [
			{
				week: "2026-10-26",
				size: 48,
				returned: [0.31, 0.22, 0.19, 0.17, 0.15, 0.15, 0.14],
			},
			{
				week: "2026-11-02",
				size: 55,
				returned: [0.29, 0.2, 0.18, 0.16, 0.15, 0.14],
			},
			{ week: "2026-11-09", size: 61, returned: [0.33, 0.24, 0.2, 0.18, 0.17] },
			{ week: "2026-11-16", size: null, returned: [null, null, null, null] },
			{ week: "2026-11-23", size: 58, returned: [0.28, 0.21, 0.19] },
			{ week: "2026-11-30", size: 70, returned: [0.35, 0.25] },
			{ week: "2026-12-07", size: 64, returned: [0.3] },
			{ week: "2026-12-14", size: 51, returned: [] },
		],
		regularity: [
			{ days: "1", people: 310 },
			{ days: "2-4", people: 240 },
			{ days: "5-14", people: 160 },
			{ days: "15+", people: null },
		],
		reminders: { sent: 420, playedSameDay: 0.41 },
		mutedGroups: [
			{ group: "invites", share: 0.04 },
			{ group: "race_results", share: 0.12 },
			{ group: "friends", share: 0.02 },
			{ group: "progress", share: 0.09 },
			{ group: "reminders", share: 0.23 },
		],
	};
}

/** GET /admin/practice */
export function adminPractice(): Practice {
	return {
		tests: 17_820,
		people: 880,
		hoursTyped: 214.6,
		medianWpm: 58,
		medianAccuracy: 95.4,
		flaggedShare: 0.012,
		flagReasons: [
			{ reason: "too_fast", tests: 140 },
			{ reason: "pasted", tests: 74 },
		],
		punctuationShare: 0.18,
		numbersShare: 0.06,
		kinds: [
			{ label: "free", share: 0.61 },
			{ label: "adaptive", share: 0.17 },
			{ label: "daily", share: 0.12 },
		],
		modes: [
			{ label: "TIME 30", share: 0.44 },
			{ label: "TIME 60", share: 0.2 },
			{ label: "WORDS 25", share: 0.11 },
		],
		languages: [
			{ label: "english", share: 0.86 },
			{ label: "spanish", share: 0.05 },
		],
		speed: Array.from({ length: 8 }, (_, i) => ({
			from: i * 20,
			to: i === 7 ? null : i * 20 + 20,
			tests: [210, 2400, 6100, 5200, 2600, 900, 280, 30][i],
		})),
	};
}

/** GET /admin/races */
export function adminRaces(): Races {
	return {
		created: 1720,
		finishedShare: 0.78,
		cancelledShare: 0.14,
		quickShare: 0.63,
		grandPrix: 12,
		rematchShare: 0.27,
		ghostShare: 0.58,
		averageRacers: 2.6,
		finishedRacersShare: 0.91,
		days: dayList().map((date, i) => ({
			date,
			quick: 30 + (i % 4) * 3,
			custom: 12 + (i % 3),
			grandPrix: i % 2,
		})),
		ratings: [
			{ from: null, to: 800, people: 22 },
			{ from: 800, to: 1000, people: 140 },
			{ from: 1000, to: 1200, people: 180 },
			{ from: 1200, to: 1400, people: 61 },
			{ from: 1400, to: 1600, people: 9 },
			{ from: 1600, to: 1800, people: null },
			{ from: 1800, to: null, people: 0 },
		],
		grandPrixDays: [
			{ date: "2026-12-16", status: "FINISHED", racers: 14, signups: 22 },
			{ date: "2026-12-15", status: "CANCELLED", racers: null, signups: null },
		],
	};
}

/** GET /admin/system */
export function adminSystem(): System {
	return {
		database: {
			bytes: 734_003_200,
			tables: [
				{ name: "Result", rows: 512_000, bytes: 520_000_000 },
				{ name: "RaceResult", rows: 61_000, bytes: 48_000_000 },
			],
		},
		notifications: [
			{ kind: "daily_reminder", sent: 410, readShare: 0.52 },
			{ kind: "race_finished", sent: 220, readShare: null },
		],
		feedback: { open: 3, thisWeek: 7 },
		extension: { browsers: 41, accounts: 33, resultsThisWeek: 260 },
		openRaces: 5,
		schedule: {
			streakReminderHour: 18,
			grandPrix: "19:00",
			keyStatHalfLifeDays: 14,
		},
		server: {
			uptimeSeconds: 200_000,
			node: "v24.18.0",
			version: "sha-4a6c7ab",
			email: true,
		},
	};
}
