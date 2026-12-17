import type { WinRule } from "./rules";

export type RaceStatus =
	| "WAITING"
	| "COUNTDOWN"
	| "RUNNING"
	| "FINISHED"
	| "CANCELLED";

export type RaceProfile = {
	id: string;
	username: string;
	displayName: string;
	avatar: string;
	/** Practice personal best. */
	bestWpm?: number;
	xp?: number;
	races?: number;
	wins?: number;
	/** Racing as a guest (no account, no profile). */
	guest?: boolean;
	/**
	 * A replay of this typist's real run filling a quick race, not a live
	 * racer. Ghosts never get results, wins or badges.
	 */
	ghost?: boolean;
	/** Set when they picked a name for this race: their profile name. */
	profileName?: string;
	/** Race rating; null for guests and ghosts. Provisional while settling. */
	rating?: number | null;
	provisional?: boolean;
};

export type RaceParticipant = RaceProfile & {
	/** Finishing order (1 = first across the line), null while racing. */
	place: number | null;
	position: number;
	wpm: number;
	finished: boolean;
	connected: boolean;
};

export type RaceResultEntry = {
	/** A user id, or a ghost's id when `ghost` is set. */
	userId: string;
	/** A ranked ghost: a replay of this typist's run, not saved to them. */
	ghost?: boolean;
	username: string;
	guest?: boolean;
	displayName: string;
	avatar: string;
	rank: number;
	wpm: number;
	accuracy: number;
	completionTime: number | null;
	isWinner: boolean;
	/** net WPM × accuracy² — decides the winner. */
	score: number;
	mistakes: number;
	/** Rating after this race and how it moved; null when not rated. */
	rating?: number | null;
	ratingChange?: number | null;
	/** Rated races after this one (5 = just placed on the board). */
	ratedRaces?: number | null;
	/** This race set the racer's best rating. */
	newPeak?: boolean;
};

/** Server-authoritative race snapshot (`race:state`). */
export type RaceState = {
	id: string;
	name: string;
	description: string | null;
	status: RaceStatus;
	subMode: number;
	language: string;
	hasNumbers: boolean;
	hasPunctuation: boolean;
	isPublic: boolean;
	winRule: WinRule;
	minAccuracy: number;
	template: string | null;
	text: string;
	host: RaceProfile;
	participants: RaceParticipant[];
	invitedUsers: string[];
	startTime: string | null;
	endsAt: string | null;
	serverTime: string;
	results: RaceResultEntry[];
	/** Set once someone starts a rematch. */
	rematchId: string | null;
	/** Made by Quick race: starts by itself at quickStartAt. */
	quick?: boolean;
	quickStartAt?: string | null;
	/** The daily Grand Prix's day (YYYY-MM-DD); null for other races. */
	grandPrix?: string | null;
	createdAt: string;
};

export type RaceListItem = {
	id: string;
	name: string;
	description: string | null;
	status: RaceStatus;
	subMode: number;
	language: string;
	isPublic: boolean;
	hasNumbers: boolean;
	hasPunctuation: boolean;
	winRule: WinRule;
	minAccuracy: number;
	template: string | null;
	host: RaceProfile;
	participantCount: number;
	/** Average practice best of the racers on the grid. */
	gridWpm: number;
	/** The first few racers, for avatar stacks. */
	racers: RaceProfile[];
	createdAt: string;
};

export type RacePulse = {
	open: number;
	racing: number;
	racersOnline: number;
	racesToday: number;
	fastestToday: { wpm: number; racer: RaceProfile } | null;
	recent: {
		raceId: string;
		name: string;
		racers: number;
		at: string;
		winner?: RaceProfile;
		wpm: number;
	}[];
};

export type RaceMessage = {
	id: string;
	content: string;
	senderId: string;
	displayName: string;
	createdAt: string;
};

export type RaceProgressEvent = {
	raceId: string;
	userId: string;
	position: number;
	wpm: number;
};

export type Ack<T> = { ok: true; data: T } | { ok: false; error: string };
