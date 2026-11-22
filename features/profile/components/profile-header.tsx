import { CalendarDays } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { formatDuration } from "../format";
import type { Profile } from "../types";

function StatTile({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-lg bg-muted/50 px-4 py-3">
			<p className="text-xs uppercase tracking-wide text-muted-foreground">
				{label}
			</p>
			<p className="text-2xl font-semibold tabular-nums">{value}</p>
		</div>
	);
}

export function ProfileHeader({
	profile,
	action,
}: {
	profile: Profile;
	action?: ReactNode;
}) {
	const data = profile.UserData;
	const name = data?.displayName || profile.email?.split("@")[0] || "Racer";

	return (
		<Card>
			<CardContent className="space-y-6 p-6">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-center">
					<Avatar className="h-20 w-20 text-2xl">
						<AvatarImage src={data?.avatar || undefined} alt={name} />
						<AvatarFallback>{name.slice(0, 2).toUpperCase()}</AvatarFallback>
					</Avatar>
					<div className="flex-1 space-y-1">
						<h1 className="text-3xl font-bold text-primary">{name}</h1>
						{profile.username && (
							<p className="text-sm text-muted-foreground">
								@{profile.username}
							</p>
						)}
						<p className="text-muted-foreground">
							{data?.bio || "No bio yet."}
						</p>
						<p className="flex items-center gap-1 text-xs text-muted-foreground">
							<CalendarDays className="h-3 w-3" />
							Racing since {new Date(profile.createdAt).toLocaleDateString()}
						</p>
					</div>
					{action}
				</div>
				<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
					<StatTile
						label="Best WPM"
						value={String(Math.round(data?.personalBest ?? 0))}
					/>
					<StatTile label="Tests" value={String(data?.completedTests ?? 0)} />
					<StatTile
						label="Time typing"
						value={formatDuration(data?.timeSpent ?? 0)}
					/>
					<StatTile label="XP" value={String(data?.xp ?? 0)} />
				</div>
			</CardContent>
		</Card>
	);
}
