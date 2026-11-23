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
	userId: string;
	username: string;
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
	host: RaceProfile;
	participantCount: number;
	/** The first few racers, for avatar stacks. */
	racers: RaceProfile[];
	createdAt: string;
};

export type RacePulse = {
	open: number;
	racing: number;
	racersOnline: number;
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
