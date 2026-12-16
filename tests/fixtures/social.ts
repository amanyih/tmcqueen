import type { FriendEntry, FriendList, Player } from "@/features/friends/api";
import type {
	RatingBoardData,
	RatingEntry,
} from "@/features/leaderboard/rating-board";
import type { MyRating } from "@/features/race/components/rating-change";
import type { NotificationItem } from "@/features/shared/components/notification-actions";
import { ADA, GRACE, LINUS, MARGARET, minutesFromNow } from "./people";

const player = (who: {
	id: string;
	username: string;
	displayName: string;
}): Player => ({
	id: who.id,
	username: who.username,
	displayName: who.displayName,
	avatar: "",
});

const friendship = (
	n: number,
	who: { id: string; username: string; displayName: string },
): FriendEntry => ({
	friendshipId: `f0000000-0000-4000-8000-00000000000${n}`,
	since: "2026-10-02T12:00:00.000Z",
	user: player(who),
});

/** GET /friend — one friend, one request waiting for you, one you sent. */
export const friendList = (
	overrides: Partial<FriendList> = {},
): FriendList => ({
	friends: [friendship(1, GRACE)],
	incoming: [friendship(2, LINUS)],
	outgoing: [friendship(3, MARGARET)],
	...overrides,
});

export const noFriends = (): FriendList => ({
	friends: [],
	incoming: [],
	outgoing: [],
});

export const FRIENDSHIP_IDS = {
	grace: "f0000000-0000-4000-8000-000000000001",
	linus: "f0000000-0000-4000-8000-000000000002",
	margaret: "f0000000-0000-4000-8000-000000000003",
};

/** GET /notification — newest first. */
export function notifications(): NotificationItem[] {
	return [
		{
			id: "n0000000-0000-4000-8000-000000000001",
			title: "Linus Torvalds wants to be friends",
			description: "Accept to race each other and see each other's bests.",
			type: "INFO",
			kind: "friend_request",
			targetUrl: `/u/${LINUS.username}`,
			readAt: null,
			createdAt: minutesFromNow(-4),
			action: { type: "friend_request", state: "pending" },
		},
		{
			id: "n0000000-0000-4000-8000-000000000002",
			title: "Badge unlocked: Overtaker",
			description: "Reach 70 WPM on a practice test. (+150 XP)",
			type: "SUCCESS",
			kind: "badge_wpm",
			targetUrl: "/profile",
			readAt: null,
			createdAt: minutesFromNow(-90),
		},
		{
			id: "n0000000-0000-4000-8000-000000000003",
			title: "Level 5",
			description:
				"You reached level 5. Keep typing and racing to level up again.",
			type: "SUCCESS",
			kind: "level_up",
			targetUrl: "/profile",
			readAt: minutesFromNow(-60),
			createdAt: minutesFromNow(-3000),
		},
	];
}

type LeaderboardEntry = {
	rank: number;
	userId: string;
	username: string;
	displayName: string;
	avatar: string;
	wpm: number;
	rawWpm: number;
	accuracy: number;
	consistency: number;
	xp: number;
	createdAt: string;
};

const leader = (
	rank: number,
	who: { id: string; username: string; displayName: string },
	wpm: number,
): LeaderboardEntry => ({
	rank,
	userId: who.id,
	username: who.username,
	displayName: who.displayName,
	avatar: "",
	wpm,
	rawWpm: wpm + 4,
	accuracy: 98 - rank * 0.5,
	consistency: 80 - rank,
	xp: 4000 - rank * 400,
	createdAt: "2026-11-25T18:00:00.000Z",
});

/** GET /result/leaderboard */
export const leaderboard = (): LeaderboardEntry[] => [
	leader(1, GRACE, 131.4),
	leader(2, LINUS, 112.2),
	leader(3, MARGARET, 104.8),
	leader(4, ADA, 92),
];

/** GET /result/leaderboard/summary */
export const leaderboardSummary = (
	me: {
		rank: number;
		wpm: number;
		accuracy: number;
		createdAt: string;
	} | null = null,
) => ({ typists: 4, median: 108.5, top: 131.4, me });

const rated = (
	rank: number,
	who: { id: string; username: string; displayName: string },
	rating: number,
): RatingEntry => ({
	rank,
	userId: who.id,
	username: who.username,
	displayName: who.displayName,
	avatar: "",
	rating,
	peak: rating + 20,
	races: 40 - rank * 5,
	wins: 20 - rank * 3,
});

/** Your own rating (GET /ratings `me`, dashboard races.rating). */
export const myRating = (overrides: Partial<MyRating> = {}): MyRating => ({
	rating: 1184,
	peak: 1212,
	races: 31,
	provisional: false,
	placed: true,
	racesToPlace: 0,
	rank: 4,
	...overrides,
});

/** GET /ratings */
export const ratingBoard = (
	overrides: Partial<RatingBoardData> = {},
): RatingBoardData => ({
	entries: [
		rated(1, GRACE, 1402),
		rated(2, LINUS, 1310),
		rated(3, MARGARET, 1255),
		rated(4, ADA, 1184),
	],
	racers: 4,
	placementRaces: 5,
	me: null,
	...overrides,
});
