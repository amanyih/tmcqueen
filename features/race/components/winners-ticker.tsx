import { Trophy } from "lucide-react";
import Link from "next/link";
import { timeAgo } from "@/features/shared/components/notification";
import type { RacePulse } from "../types";

/** Latest winners scrolling past, like a trackside board. */
export function WinnersTicker({ recent }: { recent: RacePulse["recent"] }) {
	if (!recent.length) return null;
	const items = recent.map((r) => (
		<Link
			key={r.raceId}
			href={`/typing/race/${r.raceId}`}
			className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm text-muted-foreground transition-colors hover:text-foreground"
		>
			<Trophy className="h-3.5 w-3.5 text-gold" />
			<span className="font-medium text-foreground">
				{r.winner?.displayName ?? "Someone"}
			</span>
			won {r.name}
			<span className="font-mono text-xs">
				{Math.round(r.wpm)} wpm · {r.racers} racers · {timeAgo(r.at)}
			</span>
		</Link>
	));
	return (
		<section
			className="relative overflow-hidden rounded-xl border bg-card py-3 [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]"
			aria-label="Latest winners"
		>
			<div className="flex w-max animate-marquee gap-10 pr-10 hover:[animation-play-state:paused] motion-reduce:animate-none">
				{items}
				<span aria-hidden inert className="flex gap-10">
					{items}
				</span>
			</div>
		</section>
	);
}
