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
	createdAt: string;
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
