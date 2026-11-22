import { CalendarDays } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDuration } from "../format";
import type { Profile } from "../types";

/** Level n needs n × 250 XP on top of the previous level. */
export function levelFromXp(xp: number) {
	let level = 1;
	let floor = 0;
	while (xp >= floor + level * 250) {
		floor += level * 250;
		level++;
	}
	const span = level * 250;
	return { level, into: xp - floor, span };
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<div className="px-4 first:pl-0 sm:px-6">
			<p className="text-xs text-muted-foreground">{label}</p>
			<p className="mt-0.5 font-mono text-2xl tabular-nums">{value}</p>
		</div>
	);
}

/** The "driver card": who they are, their level, and headline numbers. */
export function ProfileHeader({
	profile,
	action,
}: {
	profile: Profile;
	action?: ReactNode;
}) {
	const data = profile.UserData;
	const name = data?.displayName || profile.username || "Racer";
	const xp = data?.xp ?? 0;
	const { level, into, span } = levelFromXp(xp);

	return (
		<section className="relative overflow-hidden rounded-2xl border bg-card">
			<div
				aria-hidden
				className="h-20 bg-[repeating-linear-gradient(115deg,hsl(var(--primary)/0.14)_0_12px,transparent_12px_30px)]"
			/>
			<div className="space-y-6 px-6 pb-6">
				<div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end">
					<Avatar className="h-20 w-20 text-2xl ring-4 ring-card">
						<AvatarImage src={data?.avatar || undefined} alt={name} />
						<AvatarFallback>{name.slice(0, 2).toUpperCase()}</AvatarFallback>
					</Avatar>
					<div className="min-w-0 flex-1 space-y-0.5">
						<h1 className="truncate text-2xl font-semibold tracking-tight">
							{name}
						</h1>
						<p className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
							{profile.username && <span>@{profile.username}</span>}
							<span className="flex items-center gap-1">
								<CalendarDays className="h-3.5 w-3.5" />
								Racing since{" "}
								{new Date(profile.createdAt).toLocaleDateString(undefined, {
									month: "short",
									year: "numeric",
								})}
							</span>
						</p>
					</div>
					{action}
				</div>

				{data?.bio && <p className="max-w-2xl text-[15px]">{data.bio}</p>}

				<div className="flex flex-wrap items-center gap-x-8 gap-y-5">
					<div className="flex divide-x">
						<Stat
							label="Best WPM"
							value={String(Math.round(data?.personalBest ?? 0))}
						/>
						<Stat label="Tests" value={String(data?.completedTests ?? 0)} />
						<Stat
							label="Time typing"
							value={formatDuration(data?.timeSpent ?? 0)}
						/>
					</div>
					<div className="min-w-[12rem] flex-1 space-y-1.5">
						<div className="flex items-baseline justify-between text-xs">
							<span className="font-medium">Level {level}</span>
							<span className="font-mono text-muted-foreground">
								{xp} XP · {span - into} to level {level + 1}
							</span>
						</div>
						<div
							className="h-1.5 overflow-hidden rounded-full bg-muted"
							role="progressbar"
							aria-label="Progress to next level"
							aria-valuenow={Math.round((into / span) * 100)}
							aria-valuemin={0}
							aria-valuemax={100}
						>
							<div
								className="h-full rounded-full bg-primary"
								style={{ width: `${(into / span) * 100}%` }}
							/>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
