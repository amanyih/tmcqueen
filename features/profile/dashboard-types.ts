import type { MyRating } from "@/features/race/components/rating-change";
export type DashboardRange = "7d" | "30d" | "90d" | "365d" | "all";
export type KindFilter =
	| ""
	| "ranked"
	| "free"
	| "adaptive"
	| "drill"
	| "lesson"
	| "text"
	| "daily"
	| "custom";

export type KeyRow = {
	key: string;
	attempts: number;
	misses: number;
	latencySum: number;
	latencyCount: number;
};

export type Weakness = {
	key: string;
	score: number;
	confidence: number;
	errorRate: number;
	avgLatency: number | null;
	attempts: number;
};

export type Dashboard = {
	range: DashboardRange;
	bucket: "day" | "week";
	kpis: {
		tests: number;
		avgWpm: number | null;
		bestWpm: number | null;
		avgRaw: number | null;
		avgAccuracy: number | null;
		avgConsistency: number | null;
		timeMs: number;
		prevAvgWpm: number | null;
		prevAvgAccuracy: number | null;
		prevTests: number;
		avg7: number | null;
		avg30: number | null;
		avgAll: number | null;
		bestAll: number | null;
		currentStreak: number;
		longestStreak: number;
		activeDays: number;
	};
	trend: {
		at: string;
		wpm: number;
		best: number;
		raw: number;
		accuracy: number;
		tests: number;
	}[];
	calendar: { day: string; tests: number; ms: number }[];
	hours: { dow: number; hour: number; tests: number }[];
	breakdowns: {
		byLanguage: {
			language: string;
			tests: number;
			avgWpm: number;
			bestWpm: number;
			accuracy: number;
		}[];
		byTest: {
			mode: "TIME" | "WORDS";
			submode: number;
			tests: number;
			avgWpm: number;
			bestWpm: number;
			accuracy: number;
		}[];
		byKind: { kind: string; tests: number; avgWpm: number; accuracy: number }[];
		byExtras: {
			punctuation: boolean;
			numbers: boolean;
			tests: number;
			avgWpm: number;
			accuracy: number;
		}[];
	};
	keys: {
		language: string;
		languages: string[];
		rows: KeyRow[];
		weakness: Weakness[];
		bigrams: Weakness[];
	};
	races: {
		entered: number;
		finished: number;
		wins: number;
		podiums: number;
		avgRank: number | null;
		bestWpm: number | null;
		bestScore: number | null;
		avgAccuracy: number | null;
		rating: MyRating | null;
	};
};

export type DashboardFilters = {
	range: DashboardRange;
	language: string;
	kind: KindFilter;
	keysLanguage: string;
};

export type HistoryRow = {
	id: string;
	kind: string;
	wpm: number;
	rawWpm: number;
	accuracy: number;
	consistency: number;
	mode: "TIME" | "WORDS";
	submode: number;
	testLanguage: string;
	punctuation: boolean;
	numbers: boolean;
	duration: number;
	/** Looked scripted: kept for you, not ranked. */
	flagged?: boolean;
	createdAt: string;
};

export type RaceRow = {
	id: string;
	rank: number;
	isWinner: boolean;
	wpm: number;
	accuracy: number;
	score: number;
	completionTime: number | null;
	/** How this race moved your rating (null: not rated). */
	ratingChange?: number | null;
	race: {
		id: string;
		name: string;
		subMode: number;
		language: string;
		racers: number;
		createdAt: string;
	};
};

export type Page<T> = {
	items: T[];
	total: number;
	page: number;
	limit: number;
};

export const KIND_NAMES: Record<string, string> = {
	free: "Typing test",
	adaptive: "Adaptive",
	drill: "Drill",
	lesson: "Lesson",
	text: "Real text",
	daily: "Daily",
	custom: "Your text",
};
