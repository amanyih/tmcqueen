import {
	Award,
	Bell,
	ChevronsUp,
	Clock,
	Flag,
	FlagTriangleRight,
	Flame,
	Gauge,
	Keyboard,
	ListChecks,
	type LucideIcon,
	Medal,
	Repeat2,
	Target,
	TimerOff,
	TrendingUp,
	Trophy,
	UserCheck,
	UserPlus,
	Users,
} from "lucide-react";

export type NotificationKind = {
	icon: LucideIcon;
	/** Background and foreground for the round icon. */
	tone: string;
	/** Short category shown next to the time ("Badge · Speed"). */
	label: string;
};

const tones = {
	accent: "bg-primary/10 text-primary",
	gold: "bg-gold/15 text-gold",
	silver: "bg-silver/15 text-silver",
	bronze: "bg-bronze/15 text-bronze",
	success: "bg-success/10 text-success",
	muted: "bg-muted text-muted-foreground",
} as const;

/** Every kind of notification Hudson sends, with its icon. */
export const NOTIFICATION_KINDS: Record<string, NotificationKind> = {
	race_invite: { icon: Flag, tone: tones.accent, label: "Race invite" },
	race_rematch: { icon: Repeat2, tone: tones.accent, label: "Rematch" },
	race_won: { icon: Trophy, tone: tones.gold, label: "Race win" },
	race_podium: { icon: Medal, tone: tones.silver, label: "Podium" },
	race_finished: {
		icon: FlagTriangleRight,
		tone: tones.muted,
		label: "Race result",
	},
	race_dnf: { icon: TimerOff, tone: tones.muted, label: "Race over" },
	rating_placed: {
		icon: TrendingUp,
		tone: tones.success,
		label: "Race rating",
	},
	rating_peak: { icon: TrendingUp, tone: tones.gold, label: "Race rating" },
	friend_request: { icon: UserPlus, tone: tones.accent, label: "Friends" },
	friend_accepted: { icon: UserCheck, tone: tones.success, label: "Friends" },
	level_up: { icon: ChevronsUp, tone: tones.accent, label: "Level up" },
	badge_wpm: { icon: Gauge, tone: tones.gold, label: "Badge · Speed" },
	badge_accuracy: {
		icon: Target,
		tone: tones.success,
		label: "Badge · Accuracy",
	},
	badge_tests: {
		icon: ListChecks,
		tone: tones.accent,
		label: "Badge · Practice",
	},
	badge_time: { icon: Clock, tone: tones.accent, label: "Badge · Time" },
	badge_streak: { icon: Flame, tone: tones.bronze, label: "Badge · Streak" },
	badge_skill: { icon: Keyboard, tone: tones.accent, label: "Badge · Skill" },
	badge_race: { icon: Flag, tone: tones.gold, label: "Badge · Racing" },
	badge_social: { icon: Users, tone: tones.accent, label: "Badge · Friends" },
	badge: { icon: Award, tone: tones.gold, label: "Badge" },
	daily_reminder: { icon: Flame, tone: tones.bronze, label: "Daily streak" },
	grand_prix: { icon: Trophy, tone: tones.gold, label: "Grand Prix" },
	info: { icon: Bell, tone: tones.muted, label: "Update" },
};

export function notificationKind(kind: string | undefined | null) {
	return NOTIFICATION_KINDS[kind ?? "info"] ?? NOTIFICATION_KINDS.info;
}
