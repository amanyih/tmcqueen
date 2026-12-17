/** Shapes of GET /admin/*: aggregates only; null = fewer than five people. */
export type Overview = {
	people: {
		accounts: number;
		guests: number;
		verifiedShare: number | null;
		newThisWeek: number;
		newLastWeek: number;
	};
	active: {
		yesterday: number;
		dailyAverage: number;
		weekly: number;
		monthly: number;
		stickiness: number | null;
	};
	week: {
		tests: number;
		testsBefore: number;
		races: number;
		racesBefore: number;
		signups: number;
		signupsBefore: number;
	};
	days: {
		date: string;
		active: number;
		activeAccounts: number;
		tests: number;
		races: number;
		signups: number;
	}[];
};

export type Retention = {
	minGroup: number;
	cohorts: { week: string; size: number | null; returned: (number | null)[] }[];
	regularity: { days: string; people: number | null }[];
	reminders: { sent: number; playedSameDay: number | null };
	mutedGroups: { group: string; share: number | null }[];
};

export type Practice = {
	tests: number;
	people: number;
	hoursTyped: number;
	medianWpm: number | null;
	medianAccuracy: number | null;
	flaggedShare: number | null;
	flagReasons: { reason: string; tests: number }[];
	punctuationShare: number | null;
	numbersShare: number | null;
	kinds: { label: string; share: number | null }[];
	modes: { label: string; share: number | null }[];
	languages: { label: string; share: number | null }[];
	speed: { from: number; to: number | null; tests: number }[];
};

export type Races = {
	created: number;
	finishedShare: number | null;
	cancelledShare: number | null;
	quickShare: number | null;
	grandPrix: number;
	rematchShare: number | null;
	ghostShare: number | null;
	averageRacers: number | null;
	finishedRacersShare: number | null;
	days: { date: string; quick: number; custom: number; grandPrix: number }[];
	ratings: { from: number | null; to: number | null; people: number | null }[];
	grandPrixDays: {
		date: string;
		status: string;
		racers: number | null;
		signups: number | null;
	}[];
};

export type System = {
	database: {
		bytes: number;
		tables: { name: string; rows: number; bytes: number }[];
	};
	notifications: { kind: string; sent: number; readShare: number | null }[];
	feedback: { open: number; thisWeek: number };
	extension: {
		browsers: number;
		accounts: number | null;
		resultsThisWeek: number;
	};
	openRaces: number;
	schedule: {
		streakReminderHour: number;
		grandPrix: string;
		keyStatHalfLifeDays: number;
	};
	server: {
		uptimeSeconds: number;
		node: string;
		version: string | null;
		email: boolean;
	};
};
