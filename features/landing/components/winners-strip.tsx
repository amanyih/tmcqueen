"use client";

import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";
import type { RacePulse } from "@/features/race/types";
import { timeAgo } from "@/features/shared/components/notification";
import { get } from "@/lib/api-client";

/** Latest race winners scrolling along the bottom of the landing page. */
export function WinnersStrip() {
	const pulse = useQuery({
		queryKey: ["races", "pulse"],
		queryFn: () => get<RacePulse>("/race/pulse"),
		refetchInterval: 10_000,
	});
	const winners = pulse.data?.recent ?? [];
	if (!winners.length) return null;
	const items = winners.map((w) => (
		<span
			key={w.raceId}
			className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm text-foreground/70"
		>
			<Trophy className="h-3.5 w-3.5 text-gold" />
			<span className="font-medium text-foreground">
				{w.winner?.displayName ?? "Someone"}
			</span>
			won {w.name}
			<span className="font-mono text-xs">
				{Math.round(w.wpm)} wpm · {timeAgo(w.at)}
			</span>
		</span>
	));
	return (
		<section
			aria-label="Latest winners"
			className="flex min-w-0 flex-1 items-center gap-4 overflow-hidden"
		>
			<span className="flex shrink-0 items-center gap-2 text-[11px] uppercase tracking-wider text-foreground/70">
				<span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
				Latest winners
			</span>
			<div className="min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_5%,black_95%,transparent)]">
				<div className="flex w-max animate-marquee gap-10 pr-10 motion-reduce:animate-none">
					{items}
					<span aria-hidden inert className="flex gap-10">
						{items}
					</span>
				</div>
			</div>
		</section>
	);
}
