import { useQuery } from "@tanstack/react-query";
import {
	Award,
	CheckCircle,
	Clock,
	Crown,
	Gauge,
	Lock,
	Target,
	Trophy,
	Zap,
} from "lucide-react";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { BadgeInfo, Profile } from "../types";

const icons: Record<string, typeof Award> = {
	gauge: Gauge,
	zap: Zap,
	target: Target,
	"check-circle": CheckCircle,
	clock: Clock,
	trophy: Trophy,
	crown: Crown,
};

/** Every badge, unlocked ones highlighted with the date earned. */
export function BadgeGrid({ profile }: { profile: Profile }) {
	const { data: badges } = useQuery({
		queryKey: ["badges"],
		queryFn: () => get<BadgeInfo[]>("/badge"),
		staleTime: Number.POSITIVE_INFINITY,
	});
	const earned = new Map(
		profile.UserAchievement.map((a) => [a.Badge.id, a.createdAt]),
	);
	const list = badges ?? profile.UserAchievement.map((a) => a.Badge);

	return (
		<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
			{list.map((badge) => {
				const at = earned.get(badge.id);
				const Icon = icons[badge.icon] ?? Award;
				return (
					<li
						key={badge.id}
						className={cn(
							"flex items-start gap-3 rounded-xl border p-3.5",
							at ? "border-transparent bg-surface" : "border-dashed opacity-60",
						)}
					>
						<span
							className={cn(
								"rounded-full p-2",
								at
									? "bg-primary/15 text-primary"
									: "bg-muted text-muted-foreground",
							)}
						>
							{at ? <Icon className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
						</span>
						<div className="space-y-0.5">
							<p className="text-sm font-medium">
								{badge.name}{" "}
								<span className="text-xs font-normal text-muted-foreground">
									+{badge.xp} XP
								</span>
							</p>
							<p className="text-xs text-muted-foreground">
								{badge.description}
							</p>
							{at && (
								<p className="text-xs text-subtle">
									Unlocked {new Date(at).toLocaleDateString()}
								</p>
							)}
						</div>
					</li>
				);
			})}
		</ul>
	);
}
