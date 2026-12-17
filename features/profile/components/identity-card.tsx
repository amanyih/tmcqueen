"use client";

import { Award, CalendarDays, History, Trophy } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { UserAvatar } from "@/features/shared/components/user-avatar";
import { formatDuration } from "../format";
import { levelFromXp } from "../level";
import type { Profile } from "../types";
import { BADGE_ICONS } from "./badge-grid";

/**
 * Who this is: the sticky left column of a profile. Avatar, name, level,
 * headline numbers, newest badges and the main action (edit or add friend).
 */
export function IdentityCard({
	profile,
	action,
	historyHref,
	onBadges,
}: {
	profile: Profile;
	action?: ReactNode;
	/** Shown only on your own profile. */
	historyHref?: string;
	onBadges?: () => void;
}) {
	const data = profile.UserData;
	const name = data?.displayName || profile.username || "Typist";
	const xp = data?.xp ?? 0;
	const { level, into, span } = levelFromXp(xp);
	const badges = [...profile.UserAchievement].sort(
		(a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
	);

	return (
		<section
			aria-label="Profile"
			className="overflow-hidden rounded-2xl border bg-card"
		>
			<div
				aria-hidden
				className="h-16 bg-[repeating-linear-gradient(115deg,hsl(var(--primary)/0.16)_0_10px,transparent_10px_26px)]"
			/>
			<div className="space-y-5 px-5 pb-5">
				<div className="-mt-9 space-y-3">
					<UserAvatar
						name={name}
						avatar={data?.avatar}
						className="h-20 w-20 ring-4 ring-card [&>span]:text-2xl"
					/>
					<div className="min-w-0">
						<h1 className="truncate text-xl font-semibold tracking-tight">
							{name}
						</h1>
						{profile.username && (
							<p className="flex items-center gap-2 truncate text-sm text-muted-foreground">
								@{profile.username}
								{action && profile.verified === false && (
									<span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
										Unverified
									</span>
								)}
							</p>
						)}
					</div>
					{data?.bio && <p className="text-sm leading-relaxed">{data.bio}</p>}
					<p className="flex items-center gap-1.5 text-xs text-muted-foreground">
						<CalendarDays className="h-3.5 w-3.5" />
						Typing since{" "}
						{new Date(profile.createdAt).toLocaleDateString(undefined, {
							month: "short",
							year: "numeric",
						})}
					</p>
				</div>

				{action && <div className="[&>*]:w-full">{action}</div>}

				<div className="space-y-1.5">
					<div className="flex items-baseline justify-between gap-2">
						<span className="flex items-baseline gap-2">
							<span className="font-mono text-lg font-semibold tabular-nums">
								{xp.toLocaleString()} XP
							</span>
							<span className="text-xs text-muted-foreground">
								Level {level}
							</span>
						</span>
						<span className="font-mono text-xs text-muted-foreground">
							{span - into} to level {level + 1}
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

				<dl className="grid grid-cols-3 gap-2 text-center">
					{[
						["best", String(Math.round(data?.personalBest ?? 0)), "wpm"],
						["tests", String(data?.completedTests ?? 0), ""],
						["typed", formatDuration(data?.timeSpent ?? 0), ""],
					].map(([label, value, unit]) => (
						<div key={label} className="rounded-xl bg-muted/50 px-2 py-2.5">
							<dd className="font-mono text-lg tabular-nums">
								{value}
								{unit && (
									<span className="ml-0.5 text-[10px] text-muted-foreground">
										{unit}
									</span>
								)}
							</dd>
							<dt className="text-[11px] uppercase tracking-wider text-subtle">
								{label}
							</dt>
						</div>
					))}
				</dl>

				<RatingLine profile={profile} />

				<div>
					<div className="mb-2 flex items-center justify-between">
						<h2 className="text-xs uppercase tracking-wider text-subtle">
							Badges · {badges.length}
						</h2>
						{onBadges && badges.length > 0 && (
							<button
								type="button"
								onClick={onBadges}
								className="text-xs text-muted-foreground hover:text-foreground"
							>
								See all
							</button>
						)}
					</div>
					{badges.length ? (
						<ul className="flex flex-wrap gap-1.5">
							{badges.slice(0, 10).map(({ Badge: b }) => {
								const Icon = BADGE_ICONS[b.icon] ?? Award;
								return (
									<li
										key={b.id}
										title={`${b.name}: ${b.description}`}
										className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary"
									>
										<Icon className="h-4 w-4" />
										<span className="sr-only">{b.name}</span>
									</li>
								);
							})}
						</ul>
					) : (
						<p className="text-xs text-muted-foreground">No badges yet.</p>
					)}
				</div>

				{historyHref && (
					<Link
						href={historyHref}
						className="flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
					>
						<History className="h-4 w-4" />
						Full history
					</Link>
				)}
			</div>
		</section>
	);
}

const PLACEMENT_RACES = 5;

/** Race rating at a glance; links to the board. Nothing before a first race. */
function RatingLine({ profile }: { profile: Profile }) {
	const races = profile.ratedRaces ?? 0;
	if (profile.raceRating === undefined || races === 0) return null;
	const placed = races >= PLACEMENT_RACES;
	return (
		<Link
			href="/leaderboard?board=races"
			className="flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors hover:bg-accent"
			data-testid="profile-rating"
		>
			<Trophy className="h-4 w-4 shrink-0 text-gold" aria-hidden />
			<span className="min-w-0 flex-1">
				<span className="block text-[11px] uppercase tracking-wider text-subtle">
					Race rating
				</span>
				<span className="block truncate text-xs text-muted-foreground">
					{placed
						? `Peak ${profile.peakRating ?? profile.raceRating} · ${races} races`
						: `Placing: ${races} of ${PLACEMENT_RACES} races`}
				</span>
			</span>
			<span className="font-mono text-xl tabular-nums">
				{profile.raceRating}
			</span>
		</Link>
	);
}
