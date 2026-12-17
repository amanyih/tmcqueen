"use client";

import { Crown } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./user-avatar";

export type PodiumPlace = {
	id: string;
	name: string;
	avatar?: string;
	/** Profile link; none for ghosts and guests. */
	href?: string | null;
	/** The headline number (wpm, rating…). */
	value: ReactNode;
	unit?: string;
	/** A short line under the number. */
	detail?: ReactNode;
	/** Small extras next to the name (a ghost tag, "you"). */
	tag?: ReactNode;
	/** e.g. a rating change chip. */
	badge?: ReactNode;
	me?: boolean;
	faded?: boolean;
};

const TONE = [
	{ ring: "ring-gold/70", step: "h-24 bg-gold/15 border-gold/50" },
	{ ring: "ring-silver/70", step: "h-16 bg-silver/15 border-silver/50" },
	{ ring: "ring-bronze/70", step: "h-11 bg-bronze/15 border-bronze/50" },
];
const ORDINAL = ["1st", "2nd", "3rd"];

/**
 * The top three on steps: 2nd, 1st, 3rd from the left, the winner raised
 * and crowned. On narrow screens the steps stay side by side; names
 * truncate rather than spill over. Used for race results and both boards.
 */
export function Podium({
	places,
	label = "Podium",
	className,
}: {
	/** In finishing order: first, second, third (fewer is fine). */
	places: PodiumPlace[];
	label?: string;
	className?: string;
}) {
	const top = places.slice(0, 3);
	if (!top.length) return null;
	const order = [1, 0, 2];
	return (
		<ol
			aria-label={label}
			className={cn("grid grid-cols-3 items-end gap-2 sm:gap-4", className)}
		>
			{order.map((i) => {
				const p = top[i];
				if (!p) return <li key={`empty-${i}`} aria-hidden />;
				const tone = TONE[i];
				const who = (
					<>
						<span className="relative">
							{i === 0 && (
								<Crown
									className="absolute -top-4 left-1/2 h-4 w-4 -translate-x-1/2 text-gold"
									aria-hidden
								/>
							)}
							<UserAvatar
								name={p.name}
								avatar={p.avatar}
								className={cn(
									"ring-2 ring-offset-2 ring-offset-card",
									i === 0 ? "h-16 w-16" : "h-12 w-12",
									tone.ring,
									p.faded && "opacity-60 grayscale",
								)}
							/>
						</span>
						<span
							className={cn(
								"mt-2 block w-full truncate text-center text-sm",
								p.me ? "font-semibold" : "font-medium",
							)}
						>
							{p.name}
						</span>
					</>
				);
				return (
					<li
						key={p.id}
						className="flex min-w-0 flex-col items-center animate-pop-in"
						style={{ animationDelay: `${(2 - i) * 120}ms` }}
						data-place={i + 1}
					>
						{p.href ? (
							<Link
								href={p.href}
								className="flex w-full min-w-0 flex-col items-center rounded-lg hover:underline"
							>
								{who}
							</Link>
						) : (
							<div className="flex w-full min-w-0 flex-col items-center">
								{who}
							</div>
						)}
						{p.tag && (
							<span className="mt-0.5 flex items-center gap-1 text-xs text-subtle">
								{p.tag}
							</span>
						)}
						<p className="mt-1 font-mono text-xl tabular-nums sm:text-2xl">
							{p.value}
							{p.unit && (
								<span className="ml-1 text-xs text-muted-foreground">
									{p.unit}
								</span>
							)}
						</p>
						{p.badge && <div className="mt-0.5 text-xs">{p.badge}</div>}
						{p.detail && (
							<p className="mt-0.5 w-full truncate text-center text-[11px] text-muted-foreground">
								{p.detail}
							</p>
						)}
						<div
							className={cn(
								"mt-3 flex w-full items-start justify-center rounded-t-xl border border-b-0 pt-2 font-mono text-sm font-semibold",
								tone.step,
								"text-foreground",
								p.me && "ring-2 ring-primary/40",
							)}
						>
							{ORDINAL[i]}
						</div>
					</li>
				);
			})}
		</ol>
	);
}
