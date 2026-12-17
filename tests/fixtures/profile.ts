import type { PublicDashboardData } from "@/features/profile/components/dashboard/public-dashboard";
import type {
	Dashboard,
	HistoryRow,
	Page,
	RaceRow,
} from "@/features/profile/dashboard-types";
import type { BadgeProgress, Profile } from "@/features/profile/types";
import { GRACE, utcDay } from "./people";

/** Mondays going back from this week, oldest first. */
const weeks = (n: number) =>
	Array.from({ length: n }, (_, i) => {
		const d = new Date();
		d.setUTCDate(d.getUTCDate() - d.getUTCDay() + 1 - (n - 1 - i) * 7);
		return `${d.toISOString().slice(0, 10)}T00:00:00.000Z`;
	});

/** GET /dashboard/me — a typist improving steadily over two months. */
export function dashboard(overrides: Partial<Dashboard> = {}): Dashboard {
	return {
		range: "all",
		bucket: "week",
		kpis: {
			tests: 148,
			avgWpm: 78.4,
			bestWpm: 92,
			avgRaw: 84.1,
			avgAccuracy: 96.2,
			avgConsistency: 74.5,
			timeMs: 5_400_000,
			prevAvgWpm: 72.1,
			prevAvgAccuracy: 95.4,
			prevTests: 60,
			avg7: 82.3,
			avg30: 80.1,
			avgAll: 78.4,
			bestAll: 92,
			currentStreak: 6,
			longestStreak: 11,
			activeDays: 41,
		},
		trend: weeks(8).map((at, i) => ({
			at,
			wpm: 68 + i * 2,
			best: 75 + i * 2,
			raw: 74 + i * 2,
			accuracy: 95 + i * 0.2,
			tests: 12 + i,
		})),
		calendar: Array.from({ length: 14 }, (_, i) => ({
			day: utcDay(-i),
			tests: (i % 4) + 1,
			ms: ((i % 4) + 1) * 30_000,
		})),
		hours: [
			{ dow: 1, hour: 20, tests: 18 },
			{ dow: 3, hour: 21, tests: 25 },
			{ dow: 6, hour: 10, tests: 9 },
		],
		breakdowns: {
			byLanguage: [
				{
					language: "english",
					tests: 130,
					avgWpm: 80,
					bestWpm: 92,
					accuracy: 96.4,
				},
				{
					language: "spanish",
					tests: 18,
					avgWpm: 61,
					bestWpm: 70,
					accuracy: 94.1,
				},
			],
			byTest: [
				{
					mode: "TIME",
					submode: 30,
					tests: 90,
					avgWpm: 80,
					bestWpm: 92,
					accuracy: 96.5,
				},
				{
					mode: "WORDS",
					submode: 25,
					tests: 58,
					avgWpm: 76,
					bestWpm: 88,
					accuracy: 95.9,
				},
			],
			byKind: [
				{ kind: "free", tests: 120, avgWpm: 79, accuracy: 96.3 },
				{ kind: "adaptive", tests: 28, avgWpm: 74, accuracy: 95.8 },
			],
			byExtras: [
				{
					punctuation: false,
					numbers: false,
					tests: 140,
					avgWpm: 79,
					accuracy: 96.4,
				},
				{
					punctuation: true,
					numbers: false,
					tests: 8,
					avgWpm: 66,
					accuracy: 93.2,
				},
			],
		},
		keys: {
			language: "english",
			languages: ["english", "spanish"],
			rows: [
				{
					key: "e",
					attempts: 900,
					misses: 9,
					latencySum: 133_650,
					latencyCount: 891,
				},
				{
					key: "t",
					attempts: 700,
					misses: 7,
					latencySum: 103_950,
					latencyCount: 693,
				},
				{
					key: "q",
					attempts: 40,
					misses: 9,
					latencySum: 13_950,
					latencyCount: 31,
				},
				{
					key: "z",
					attempts: 35,
					misses: 8,
					latencySum: 12_690,
					latencyCount: 27,
				},
			],
			weakness: [
				{
					key: "q",
					score: 0.82,
					confidence: 0.6,
					errorRate: 0.225,
					avgLatency: 450,
					attempts: 40,
				},
				{
					key: "z",
					score: 0.77,
					confidence: 0.55,
					errorRate: 0.228,
					avgLatency: 470,
					attempts: 35,
				},
			],
			bigrams: [
				{
					key: "qu",
					score: 0.7,
					confidence: 0.5,
					errorRate: 0.2,
					avgLatency: 400,
					attempts: 30,
				},
			],
		},
		races: {
			entered: 31,
			finished: 29,
			wins: 9,
			podiums: 17,
			avgRank: 2.1,
			bestWpm: 104,
			bestScore: 98.2,
			avgAccuracy: 96.8,
			rating: {
				rating: 1184,
				peak: 1212,
				races: 31,
				provisional: false,
				placed: true,
				racesToPlace: 0,
				rank: 7,
			},
		},
		...overrides,
	};
}

/** GET /dashboard/me for someone who hasn't typed yet. */
export function emptyDashboard(): Dashboard {
	const d = dashboard();
	return {
		...d,
		kpis: {
			...d.kpis,
			tests: 0,
			avgWpm: null,
			bestWpm: null,
			avgRaw: null,
			avgAccuracy: null,
			avgConsistency: null,
			timeMs: 0,
			prevAvgWpm: null,
			prevAvgAccuracy: null,
			prevTests: 0,
			avg7: null,
			avg30: null,
			avgAll: null,
			bestAll: null,
			currentStreak: 0,
			longestStreak: 0,
			activeDays: 0,
		},
		trend: [],
		calendar: [],
		hours: [],
		breakdowns: { byLanguage: [], byTest: [], byKind: [], byExtras: [] },
		keys: {
			language: "english",
			languages: [],
			rows: [],
			weakness: [],
			bigrams: [],
		},
		races: {
			entered: 0,
			finished: 0,
			wins: 0,
			podiums: 0,
			avgRank: null,
			rating: null,
			bestWpm: null,
			bestScore: null,
			avgAccuracy: null,
		},
	};
}

/** GET /dashboard/user/:handle */
export function publicDashboard(): PublicDashboardData {
	const d = dashboard();
	return {
		kpis: {
			bestWpm: 101,
			avg30: 94.5,
			tests: 412,
			timeMs: 14_400_000,
			currentStreak: 3,
			longestStreak: 20,
			activeDays: 120,
		},
		bests: [
			{
				mode: "TIME",
				submode: 30,
				language: "english",
				wpm: 101,
				accuracy: 98,
				at: "2026-11-28T12:00:00.000Z",
			},
			{
				mode: "WORDS",
				submode: 50,
				language: "english",
				wpm: 96,
				accuracy: 97,
				at: "2026-11-21T12:00:00.000Z",
			},
		],
		calendar: d.calendar,
		races: { ...d.races, entered: 80, wins: 41 },
	};
}

/** Rows for GET /dashboard/me/history. */
export function historyRows(n = 3): HistoryRow[] {
	const kinds = ["free", "adaptive", "daily", "drill"];
	return Array.from({ length: n }, (_, i) => ({
		id: `e0000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
		kind: kinds[i % kinds.length],
		wpm: 92 - i * 3,
		rawWpm: 96 - i * 3,
		accuracy: 97 - (i % 3),
		consistency: 80 - i,
		mode: i % 2 ? "WORDS" : "TIME",
		submode: i % 2 ? 25 : 30,
		testLanguage: "english",
		punctuation: false,
		numbers: false,
		duration: 30_000,
		createdAt: new Date(Date.UTC(2026, 10, 20 - i, 18)).toISOString(),
	}));
}

export const page = <T>(
	items: T[],
	overrides: Partial<Page<T>> = {},
): Page<T> => ({
	items,
	total: items.length,
	page: 0,
	limit: 25,
	...overrides,
});

/** Rows for GET /dashboard/me/races. */
export function raceRows(n = 2): RaceRow[] {
	return Array.from({ length: n }, (_, i) => ({
		id: `r0000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
		rank: i + 1,
		isWinner: i === 0,
		wpm: 104 - i * 9,
		accuracy: 98 - i,
		score: 98.2 - i * 9,
		completionTime: 21_000 + i * 2000,
		race: {
			id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(i + 1).padStart(12, "0")}`,
			name: i === 0 ? "Copper Grand Prix" : "Desert Showdown",
			subMode: 25,
			language: "english",
			racers: 3,
			createdAt: new Date(Date.UTC(2026, 10, 25 - i, 19)).toISOString(),
		},
	}));
}

/** GET /dashboard/me/improvement */
export const improvement = () => ({
	language: "english",
	tests: 60,
	window: 30,
	wpm: { before: 72, after: 82 },
	keys: [
		{
			key: "q",
			before: { latency: 480, errorRate: 26 },
			after: { latency: 420, errorRate: 22 },
			latencyChange: -60,
			errorChange: -4,
		},
		{
			key: "z",
			before: { latency: 450, errorRate: 20 },
			after: { latency: 470, errorRate: 21 },
			latencyChange: 20,
			errorChange: 1,
		},
	],
});

/** GET /user/me/badge-progress */
export const badgeProgress = (): Record<string, BadgeProgress> => ({
	practice_100_wpm: { current: 92, target: 100, metric: "wpm", earned: false },
	practice_100_tests: {
		current: 148,
		target: 100,
		metric: "tests",
		earned: true,
	},
});

/** GET /user/:handle — someone else's public profile. */
export function publicProfile(
	who: { id: string; username: string; displayName: string } = GRACE,
): Profile {
	return {
		id: who.id,
		username: who.username,
		verified: true,
		createdAt: "2026-06-01T10:00:00.000Z",
		raceRating: 1402,
		ratedRaces: 35,
		peakRating: 1422,
		UserData: {
			displayName: who.displayName,
			avatar: "",
			bio: "Found the first bug.",
			xp: 3100,
			personalBest: 101,
			completedTests: 412,
			timeSpent: 14_400_000,
		},
		UserAchievement: [],
	};
}
