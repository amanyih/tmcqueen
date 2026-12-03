"use client";

import { motion } from "framer-motion";
import { Zap } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { PublicStats } from "../hooks/use-public-stats";
import { CountUp } from "./count-up";

/** "now", "5m ago", "3h ago", "2d ago". */
function shortAgo(iso: string) {
	const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
	if (s < 60) return "now";
	if (s < 3600) return `${Math.round(s / 60)}m ago`;
	if (s < 86_400) return `${Math.round(s / 3600)}h ago`;
	return `${Math.round(s / 86_400)}d ago`;
}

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
			role="group"
			aria-label={label}
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.35 + 0.05 * index, duration: 0.5 }}
			className={cn(
				"flex min-h-0 flex-col justify-between gap-2 overflow-hidden rounded-2xl border border-foreground/10 bg-background/60 p-4 backdrop-blur-md",
				className,
			)}
		>
			<p className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-foreground/70">
				{live && <Live />}
				{label}
			</p>
			{children}
		</motion.div>
	);
}

function Big({
	value,
	suffix = "",
	className,
}: {
	value: number;
	suffix?: string;
	className?: string;
}) {
	return (
		<p
			className={cn(
				"font-mono text-3xl tabular-nums leading-none text-foreground xl:text-4xl",
				className,
			)}
		>
			<CountUp to={value} suffix={suffix} duration={1.4} />
		</p>
	);
}

function Sparkline({ values }: { values: number[] }) {
	const max = Math.max(1, ...values);
	return (
		<div className="flex h-8 items-end gap-[3px]" aria-hidden>
			{values.map((v, i) => (
				<span
					key={`h${23 - i}`}
					className={cn(
						"flex-1 rounded-t-sm",
						i === values.length - 1 ? "bg-primary" : "bg-foreground/25",
					)}
					style={{ height: `${Math.max(8, (v / max) * 100)}%` }}
				/>
			))}
		</div>
	);
}

/**
 * Everything happening on Keys right now, packed into one screen: a 4×4
 * grid that stretches to fill the space next to the hero.
 */
export function LiveBento({ data }: { data: PublicStats }) {
	return (
		<section
			aria-label="Live on Keys"
			className="grid h-full min-h-0 grid-cols-2 gap-2.5 sm:grid-cols-4 sm:grid-rows-[repeat(4,minmax(0,1fr))]"
		>
			<Tile
				label="Racing now"
				live
				index={0}
				className="col-span-2 border-primary/30 bg-primary/[0.12] sm:row-span-2"
			>
				<p className="font-mono text-6xl tabular-nums leading-none text-foreground xl:text-7xl">
					{data.live.racing}
				</p>
				<div className="flex gap-5 text-sm text-foreground/70">
					<span>
						<span className="font-mono text-foreground">
							{data.live.racersOnline}
						</span>{" "}
						racers in
					</span>
					<span>
						<span className="font-mono text-foreground">{data.live.open}</span>{" "}
						open grids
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
				<div className="flex items-end gap-4">
					<Big value={data.testsToday} />
					<div className="flex-1">
						<Sparkline values={data.testsPerHour} />
					</div>
				</div>
			</Tile>

			<Tile label="Fastest today" index={2} className="col-span-2">
				{data.fastestToday ? (
					<div className="flex items-end justify-between gap-3">
						<Link
							href={`/u/${data.fastestToday.username || data.fastestToday.userId}`}
							className="truncate font-medium text-foreground hover:underline"
						>
							{data.fastestToday.displayName}
						</Link>
						<p className="font-mono text-3xl tabular-nums leading-none text-foreground">
							{Math.round(data.fastestToday.wpm)}
							<span className="ml-1 text-xs text-foreground/65">wpm</span>
						</p>
					</div>
				) : (
					<p className="text-sm text-foreground/60">
						Nobody yet — set the pace.
					</p>
				)}
			</Tile>

			<Tile label="Words typed" index={3}>
				<Big value={data.wordsTyped} />
			</Tile>
			<Tile label="Accuracy today" index={4}>
				<Big value={Math.round(data.avgAccuracyToday)} suffix="%" />
			</Tile>
			<Tile label="Racers" index={5}>
				<Big value={data.racers} />
			</Tile>
			<Tile label="Languages" index={6}>
				<Big value={data.languages} />
			</Tile>

			<Tile label="Fresh personal bests" index={7} className="col-span-2">
				{data.recentPbs.length ? (
					<ul className="space-y-1">
						{data.recentPbs.slice(0, 3).map((pb) => (
							<li
								key={`${pb.userId}-${pb.at}`}
								className="flex items-center gap-2.5 text-sm"
							>
								<Zap className="h-3 w-3 shrink-0 text-primary" />
								<span className="flex-1 truncate text-foreground">
									{pb.displayName}
								</span>
								<span className="font-mono text-foreground/80">
									{Math.round(pb.wpm)}
								</span>
								<span className="w-14 shrink-0 whitespace-nowrap text-right text-xs text-foreground/65">
									{shortAgo(pb.at)}
								</span>
							</li>
						))}
					</ul>
				) : (
					<p className="text-sm text-foreground/60">
						The first PB of the day is up for grabs.
					</p>
				)}
			</Tile>

			<Tile label="All-time top speed" index={8} className="col-span-2">
				<ol className="space-y-1">
					{data.podium.map((p, i) => (
						<li key={p.userId} className="flex items-center gap-2.5 text-sm">
							<span
								className={cn(
									"w-3 font-mono",
									["text-gold", "text-silver", "text-bronze"][i],
								)}
							>
								{i + 1}
							</span>
							<span className="flex-1 truncate text-foreground">
								{p.displayName}
							</span>
							<span className="font-mono text-foreground/80">
								{Math.round(p.wpm)} wpm
							</span>
						</li>
					))}
				</ol>
			</Tile>
		</section>
	);
}
