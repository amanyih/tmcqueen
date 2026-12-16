import type {
	DailyEntry,
	DailyToday,
} from "@/features/practice/hooks/use-daily";
import type { Today } from "@/features/practice/hooks/use-today";
import type { Streak } from "@/features/practice/lib/daily-streak";
import type { ServerStatRow } from "@/features/practice/lib/key-stat-maps";
import type { ResultDetail } from "@/features/profile/lib/metrics-from-result";
import type { PersonalBestRow } from "@/features/profile/types";
import { ADA, GRACE, LINUS, MARGARET, utcDay } from "./people";

/** GET /result/me/bests */
export const personalBests = (): PersonalBestRow[] => [
	{
		mode: "TIME",
		submode: 30,
		testLanguage: "english",
		wpm: 92,
		accuracy: 97,
		createdAt: "2026-11-20T18:00:00.000Z",
	},
	{
		mode: "TIME",
		submode: 60,
		testLanguage: "english",
		wpm: 84,
		accuracy: 96,
		createdAt: "2026-11-10T18:00:00.000Z",
	},
	{
		mode: "WORDS",
		submode: 25,
		testLanguage: "english",
		wpm: 88,
		accuracy: 98,
		createdAt: "2026-11-18T18:00:00.000Z",
	},
];

/** GET /stats/me/today */
export const today = (overrides: Partial<Today> = {}): Today => ({
	tests: 4,
	ms: 150_000,
	streak: 6,
	...overrides,
});

type KeyRow = ServerStatRow;

const row = (
	key: string,
	attempts: number,
	misses: number,
	ms: number,
): KeyRow => ({
	key,
	attempts,
	misses,
	latencySum: ms * (attempts - misses),
	latencyCount: attempts - misses,
	errorRate: Math.round((misses / attempts) * 1000) / 1000,
	avgLatency: ms,
});

/** GET /stats/me/keys — fluent on common letters, shaky on q, z and x. */
export const keyStats = (): KeyRow[] => [
	row("e", 900, 9, 150),
	row("t", 700, 7, 150),
	row("a", 650, 8, 160),
	row("o", 600, 6, 160),
	row("n", 560, 6, 165),
	row("s", 540, 5, 160),
	row("q", 40, 9, 450),
	row("z", 35, 8, 470),
	row("x", 45, 7, 420),
];

/** GET /stats/me/bigrams */
export const bigramStats = (): KeyRow[] => [
	row("th", 300, 3, 140),
	row("qu", 30, 6, 400),
];

/** GET /stats/me/lessons */
export const lessonProgress = (
	overrides: Partial<{
		unlocked: number | null;
		keys: Record<string, unknown>;
	}> = {},
) => ({ language: "english", unlocked: null, keys: {}, ...overrides });

/** GET /daily/streak/me */
export const dailyStreak = (overrides: Partial<Streak> = {}): Streak => ({
	current: 6,
	best: 11,
	playedToday: false,
	...overrides,
});

const entry = (
	rank: number,
	who: { id: string; username: string; displayName: string },
	wpm: number,
	accuracy: number,
): DailyEntry => ({
	rank,
	userId: who.id,
	username: who.username,
	displayName: who.displayName,
	avatar: "",
	xp: 1000 + rank * 10,
	wpm,
	accuracy,
});

export const DAILY_TEXT =
	"the quick brown fox jumps over the lazy dog while seven bright stars watch from far above";

/** GET /daily/today */
export const dailyToday = (
	overrides: Partial<DailyToday> = {},
): DailyToday => ({
	id: "d0000000-0000-4000-8000-000000000001",
	date: utcDay(),
	language: "english",
	text: DAILY_TEXT,
	words: DAILY_TEXT.split(" ").length,
	endsAt: `${utcDay(1)}T00:00:00.000Z`,
	entrants: 3,
	top: [
		entry(1, GRACE, 121, 99),
		entry(2, LINUS, 97, 97),
		entry(3, MARGARET, 88, 98),
	],
	me: null,
	...overrides,
});

/** GET /daily/day — a past (or today's) challenge's header. */
export const dailyDay = (date = utcDay(), language = "english") => ({
	id: `d0000000-0000-4000-8000-${date.replace(/-/g, "").padStart(12, "0")}`,
	date,
	language,
	words: 18,
	entrants: 3,
});

/** GET /daily/:id/board — the day's ranking (with when each was typed). */
export const dailyBoard = () =>
	dailyToday().top.map((e, i) => ({
		...e,
		createdAt: `${utcDay()}T0${i + 1}:00:00.000Z`,
	}));

/** GET /result/:id — a saved practice result, as the history page shows it. */
export const resultDetail = (
	overrides: Partial<ResultDetail> = {},
): ResultDetail => ({
	id: "e0000000-0000-4000-8000-000000000001",
	kind: "free",
	wpm: 92,
	rawWpm: 96,
	accuracy: 97,
	consistency: 81,
	burst: 128,
	duration: 30_000,
	mode: "TIME",
	submode: 30,
	testLanguage: "english",
	punctuation: false,
	numbers: false,
	charactersTotal: 240,
	charStats: { correct: 230, incorrect: 2, corrected: 6, keystrokes: 240 },
	wpmSeries: [70, 82, 88, 90, 91, 92, 92, 93, 92, 92],
	rawSeries: [80, 90, 96, 96, 98, 96, 96, 98, 96, 96],
	errorSeries: [1, 0, 1, 0, 0, 1, 0, 0, 0, 0],
	keySpacing: Array.from({ length: 60 }, (_, i) => 110 + ((i * 37) % 60)),
	keyStats: { e: [60, 1, 9000, 59], t: [40, 0, 6000, 40], q: [4, 2, 1800, 2] },
	bigramStats: null,
	createdAt: "2026-11-20T18:00:00.000Z",
	...overrides,
});

/** POST /result reply. */
export const savedResult = (
	overrides: Partial<{
		id: string;
		newBadges: { name: string; xp: number }[];
	}> = {},
) => ({
	id: "e0000000-0000-4000-8000-000000000099",
	userId: ADA.id,
	newBadges: [] as { name: string; xp: number }[],
	...overrides,
});
