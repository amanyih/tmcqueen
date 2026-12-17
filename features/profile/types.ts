/** How close you are to a badge (your own profile only). */
export type BadgeProgress = {
	current: number;
	target: number;
	metric: string;
	earned: boolean;
};

export type BadgeInfo = {
	id: string;
	key: string;
	name: string;
	description: string;
	icon: string;
	xp: number;
	type: string;
};

export type ProfileData = {
	displayName: string;
	avatar: string;
	bio: string | null;
	xp: number;
	personalBest: number;
	completedTests: number;
	timeSpent: number;
};

/** Shape shared by GET /user/me and the public GET /user/:id. */
export type Profile = {
	id: string;
	username: string;
	email?: string;
	/** Email verified (shown as a check by the name). */
	verified?: boolean;
	createdAt: string;
	/** Race rating (everyone starts at 1000) and how many rated races. */
	raceRating?: number;
	ratedRaces?: number;
	peakRating?: number;
	UserData: ProfileData | null;
	UserAchievement: { createdAt: string; Badge: BadgeInfo }[];
};

export type PracticeResult = {
	id: string;
	wpm: number;
	rawWpm: number;
	accuracy: number;
	mode: "TIME" | "WORDS";
	submode: number;
	testLanguage: string;
	duration: number;
	createdAt: string;
};

export type PersonalBestRow = {
	mode: "TIME" | "WORDS";
	submode: number;
	testLanguage: string;
	wpm: number;
	accuracy: number;
	createdAt: string;
};

export type RaceHistoryRow = {
	id: string;
	rank: number;
	isWinner: boolean;
	wpm: number;
	completionTime: number | null;
	race: { id: string; name: string; racers: number; createdAt: string };
};
