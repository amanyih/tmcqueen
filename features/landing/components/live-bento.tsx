"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Trophy, Zap } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { RacePulse } from "@/features/race/types";
import { timeAgo } from "@/features/shared/components/notification";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { usePublicStats } from "../hooks/use-public-stats";
import { CountUp } from "./count-up";

function Live() {
	return (
		<span className="relative flex h-2 w-2">
			<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
			<span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
		</span>
	);
}

function Tile({
	label,
	live,
	children,
	className,
	index,
}: {
	label: string;
	live?: boolean;
	children: ReactNode;
	className?: string;
	index: number;
}) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 14 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.5 + 0.05 * index, duration: 0.5 }}
			className={cn(
				"flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-black/45 p-5 backdrop-blur-md",
				className,
			)}
		>
			<p className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/55">
				{live && <Live />}
				{label}
			</p>
			{children}
		</motion.div>
	);
}

function Big({ value, suffix = "" }: { value: number; suffix?: string }) {
	return (
		<p className="font-mono text-4xl tabular-nums text-white md:text-5xl">
			<CountUp to={value} suffix={suffix} duration={1.4} />
		</p>
	);
}

function Sparkline({ values }: { values: number[] }) {
	const max = Math.max(1, ...values);
	return (
		<div className="flex h-12 items-end gap-[3px]" aria-hidden>
			{values.map((v, i) => (
				<span
					key={`h${23 - i}`}
					className={cn(
						"flex-1 rounded-t-sm",
						i === values.length - 1 ? "bg-primary" : "bg-white/25",
					)}
					style={{ height: `${Math.max(6, (v / max) * 100)}%` }}
				/>
			))}
		</div>
	);
}

/** A busy, live-feeling grid of what's happening on Keys right now. */
export function LiveBento() {
	const { data } = usePublicStats();
	const pulse = useQuery({
		queryKey: ["races", "pulse"],
		queryFn: () => get<RacePulse>("/race/pulse"),
		refetchInterval: 10_000,
	});
	if (!data) return null;
	const winners = pulse.data?.recent ?? [];

	return (
		<section
			aria-label="Live on Keys"
			className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-2 gap-3 px-4 pb-10 sm:px-8 md:grid-cols-6"
		>
			<Tile
				label="Racing now"
				live
				index={0}
				className="col-span-2 md:col-span-2 md:row-span-2 border-primary/30 bg-primary/[0.12]"
			>
				<p className="font-mono text-7xl tabular-nums text-white md:text-8xl">
					{data.live.racing}
				</p>
				<div className="flex gap-6 text-sm text-white/70">
					<span>
						<span className="font-mono text-white">
							{data.live.racersOnline}
						</span>{" "}
						racers in
					</span>
					<span>
						<span className="font-mono text-white">{data.live.open}</span> open
						grids
					</span>
				</div>
				<Link
					href="/typing/race"
					className="text-sm font-medium text-primary hover:underline"
				>
					Jump into Typing McQueen →
				</Link>
			</Tile>

			<Tile label="Tests today" live index={1} className="col-span-2">
				<Big value={data.testsToday} />
				<Sparkline values={data.testsPerHour} />
			</Tile>

			<Tile label="Fastest today" index={2} className="col-span-2">
				{data.fastestToday ? (
					<div className="flex items-end justify-between gap-3">
						<Link
							href={`/u/${data.fastestToday.username || data.fastestToday.userId}`}
							className="truncate text-lg font-medium text-white hover:underline"
						>
							{data.fastestToday.displayName}
						</Link>
						<p className="font-mono text-4xl tabular-nums text-white">
							{Math.round(data.fastestToday.wpm)}
							<span className="ml-1 text-sm text-white/50">wpm</span>
						</p>
					</div>
				) : (
					<p className="text-sm text-white/60">Nobody yet — set the pace.</p>
				)}
			</Tile>

			<Tile label="Words typed" index={3}>
				<Big value={data.wordsTyped} />
			</Tile>

			<Tile label="Accuracy today" index={4}>
				<Big value={Math.round(data.avgAccuracyToday)} suffix="%" />
			</Tile>

			<Tile
				label="Fresh personal bests"
				index={5}
				className="col-span-2 md:row-span-2"
			>
				{data.recentPbs.length ? (
					<ul className="space-y-2.5">
						{data.recentPbs.map((pb) => (
							<li
								key={`${pb.userId}-${pb.at}`}
								className="flex items-center gap-3 text-sm"
							>
								<Zap className="h-3.5 w-3.5 shrink-0 text-primary" />
								<span className="flex-1 truncate text-white">
									{pb.displayName}
								</span>
								<span className="font-mono text-white/80">
									{Math.round(pb.wpm)}
								</span>
								<span className="w-16 text-right text-xs text-white/45">
									{timeAgo(pb.at)}
								</span>
							</li>
						))}
					</ul>
				) : (
					<p className="text-sm text-white/60">
						The first PB of the day is up for grabs.
					</p>
				)}
			</Tile>

			<Tile label="All-time top speed" index={6} className="col-span-2">
				<ol className="space-y-1.5">
					{data.podium.map((p, i) => (
						<li key={p.userId} className="flex items-center gap-3 text-sm">
							<span
								className={cn(
									"w-4 font-mono",
									["text-gold", "text-silver", "text-bronze"][i],
								)}
							>
								{i + 1}
							</span>
							<span className="flex-1 truncate text-white">
								{p.displayName}
							</span>
							<span className="font-mono text-white/80">
								{Math.round(p.wpm)} wpm
							</span>
						</li>
					))}
				</ol>
			</Tile>

			<Tile label="Racers" index={7}>
				<Big value={data.racers} />
			</Tile>

			<Tile label="Languages" index={8}>
				<Big value={data.languages} />
			</Tile>

			{winners.length > 0 && (
				<Tile
					label="Latest winners"
					live
					index={9}
					className="col-span-2 md:col-span-6"
				>
					<div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_5%,black_95%,transparent)]">
						<div className="flex w-max animate-marquee gap-10 pr-10 motion-reduce:animate-none">
							{[...winners, ...winners].map((w, i) => (
								<span
									key={`${w.raceId}-${i}`}
									className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm text-white/70"
								>
									<Trophy className="h-3.5 w-3.5 text-gold" />
									<span className="font-medium text-white">
										{w.winner?.displayName ?? "Someone"}
									</span>
									won {w.name}
									<span className="font-mono text-xs">
										{Math.round(w.wpm)} wpm · {timeAgo(w.at)}
									</span>
								</span>
							))}
						</div>
					</div>
				</Tile>
			)}
		</section>
	);
}
