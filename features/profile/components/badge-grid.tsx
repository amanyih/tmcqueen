import { useQuery } from "@tanstack/react-query";
import {
	Activity,
	Award,
	Calendar,
	CheckCircle,
	Clock,
	Crown,
	Flag,
	Flame,
	Gauge,
	Hash,
	Infinity as InfinityIcon,
	Languages,
	Lock,
	Medal,
	Quote,
	Rocket,
	Route,
	ShieldCheck,
	Sparkles,
	Target,
	Timer,
	Trophy,
	Users,
	Zap,
} from "lucide-react";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { BadgeInfo, BadgeProgress, Profile } from "../types";

export const BADGE_ICONS: Record<string, typeof Award> = {
	shield: ShieldCheck,
	activity: Activity,
	award: Award,
	calendar: Calendar,
	"check-circle": CheckCircle,
	clock: Clock,
	crown: Crown,
	flag: Flag,
	flame: Flame,
	gauge: Gauge,
	hash: Hash,
	infinity: InfinityIcon,
	languages: Languages,
	medal: Medal,
	quote: Quote,
	rocket: Rocket,
	route: Route,
	sparkles: Sparkles,
	target: Target,
	timer: Timer,
	trophy: Trophy,
	users: Users,
	zap: Zap,
};

const groups: { type: string; label: string }[] = [
	{ type: "WPM", label: "Speed" },
	{ type: "ACCURACY", label: "Accuracy & control" },
	{ type: "TESTS", label: "Laps" },
	{ type: "TIME", label: "Time & endurance" },
	{ type: "STREAK", label: "Habits" },
	{ type: "SKILL", label: "Variety" },
	{ type: "RACE", label: "Racing" },
	{ type: "SOCIAL", label: "Friends" },
];

/** "42 / 60 min", "45 / 50 wpm", "3 / 10". */
function progressLabel({ current, target, metric }: BadgeProgress) {
	if (metric === "timeSpentMs") {
		return `${Math.floor(current / 60_000)} / ${Math.round(target / 60_000)} min`;
	}
	const unit = /Wpm|Burst/.test(metric) ? " wpm" : "";
	return `${Math.floor(current)} / ${target}${unit}`;
}

/**
 * Every badge by category; unlocked ones lit, locked ones dimmed. On your
 * own profile (`showProgress`), locked badges show how close you are.
 */
export function BadgeGrid({
	profile,
	showProgress = false,
}: {
	profile: Profile;
	showProgress?: boolean;
}) {
	const { data: badges } = useQuery({
		queryKey: ["badges"],
		queryFn: () => get<BadgeInfo[]>("/badge"),
		staleTime: Number.POSITIVE_INFINITY,
	});
	const { data: progress } = useQuery({
		queryKey: ["me", "badge-progress"],
		queryFn: () =>
			get<Record<string, BadgeProgress>>("/user/me/badge-progress"),
		enabled: showProgress,
	});
	const earned = new Map(
		profile.UserAchievement.map((a) => [a.Badge.id, a.createdAt]),
	);
	const list = badges ?? profile.UserAchievement.map((a) => a.Badge);
	const unlocked = list.filter((b) => earned.has(b.id)).length;

	return (
		<div className="space-y-8">
			<div className="space-y-2">
				<div className="flex items-baseline justify-between text-sm">
					<span className="font-medium">
						{unlocked} of {list.length} unlocked
					</span>
					<span className="font-mono text-xs text-muted-foreground">
						{list.length ? Math.round((unlocked / list.length) * 100) : 0}%
					</span>
				</div>
				<div className="h-1.5 overflow-hidden rounded-full bg-muted">
					<div
						className="h-full rounded-full bg-primary"
						style={{
							width: `${list.length ? (unlocked / list.length) * 100 : 0}%`,
						}}
					/>
				</div>
			</div>
			{groups.map((group) => {
				const inGroup = list.filter((b) => b.type === group.type);
				if (!inGroup.length) return null;
				const got = inGroup.filter((b) => earned.has(b.id)).length;
				return (
					<section key={group.type} className="space-y-3">
						<h3 className="flex items-baseline gap-2 text-xs font-medium uppercase tracking-wider text-subtle">
							{group.label}
							<span className="font-mono normal-case tracking-normal">
								{got}/{inGroup.length}
							</span>
						</h3>
						<ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{inGroup.map((badge) => {
								const at = earned.get(badge.id);
								const Icon = BADGE_ICONS[badge.icon] ?? Award;
								const toward = !at ? progress?.[badge.key] : undefined;
								return (
									<li
										key={badge.id}
										className={cn(
											"flex items-start gap-3 rounded-xl border p-3",
											at ? "border-transparent bg-surface" : "border-dashed",
										)}
									>
										<span
											className={cn(
												"flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
												at
													? "bg-primary/15 text-primary"
													: "bg-muted text-subtle",
											)}
										>
											{at ? (
												<Icon className="h-4 w-4" />
											) : (
												<Lock className="h-3.5 w-3.5" />
											)}
										</span>
										<div className="min-w-0 space-y-0.5">
											<p
												className={cn(
													"text-sm font-medium",
													!at && "text-muted-foreground",
												)}
											>
												{badge.name}{" "}
												<span className="font-mono text-xs font-normal text-subtle">
													+{badge.xp}
												</span>
											</p>
											<p className="text-xs text-muted-foreground">
												{badge.description}
											</p>
											{at && (
												<p className="text-xs text-subtle">
													{new Date(at).toLocaleDateString()}
												</p>
											)}
											{toward && toward.target > 0 && (
												<div className="pt-1.5">
													<div
														className="h-1 overflow-hidden rounded-full bg-muted"
														role="progressbar"
														aria-label={`${badge.name} progress`}
														aria-valuenow={Math.round(
															(toward.current / toward.target) * 100,
														)}
														aria-valuemin={0}
														aria-valuemax={100}
													>
														<div
															className="h-full rounded-full bg-primary/60"
															style={{
																width: `${Math.min(100, (toward.current / toward.target) * 100)}%`,
															}}
														/>
													</div>
													<p className="mt-1 font-mono text-[11px] text-subtle tabular-nums">
														{progressLabel(toward)}
													</p>
												</div>
											)}
										</div>
									</li>
								);
							})}
						</ul>
					</section>
				);
			})}
		</div>
	);
}
