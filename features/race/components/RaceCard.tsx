import { Globe, Lock, Users } from "lucide-react";
import Link from "next/link";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { RaceListItem } from "../types";
import { RacerAvatar } from "./racer-avatar";

const statusLabel: Record<RaceListItem["status"], string> = {
	WAITING: "Open",
	COUNTDOWN: "Starting",
	RUNNING: "Racing",
	FINISHED: "Finished",
	CANCELLED: "Cancelled",
};

export const RaceCard = ({ race }: { race: RaceListItem }) => {
	const open = race.status === "WAITING";
	return (
		<Link
			href={`/typing/race/${race.id}`}
			className="block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
		>
			<Card className="h-full transition hover:-translate-y-0.5 hover:shadow-lg">
				<CardHeader className="pb-2">
					<CardTitle className="flex items-start justify-between gap-2 text-lg text-primary">
						<span className="truncate">{race.name}</span>
						<span
							className={cn(
								"shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
								open
									? "bg-success/15 text-success"
									: "bg-muted text-muted-foreground",
							)}
						>
							{statusLabel[race.status]}
						</span>
					</CardTitle>
					<CardDescription className="flex items-center gap-2">
						<RacerAvatar racer={race.host} className="h-6 w-6" />
						<span className="text-foreground">{race.host.displayName}</span>
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
					<span className="flex items-center gap-1">
						<Users className="h-4 w-4" />
						{race.participantCount}
					</span>
					<span>{race.subMode} words</span>
					<span className="capitalize">{race.language}</span>
					{race.hasPunctuation && <span>punctuation</span>}
					{race.hasNumbers && <span>numbers</span>}
					<span className="flex items-center gap-1">
						{race.isPublic ? (
							<Globe className="h-4 w-4" />
						) : (
							<Lock className="h-4 w-4" />
						)}
						{race.isPublic ? "Public" : "Invite only"}
					</span>
				</CardContent>
			</Card>
		</Link>
	);
};
