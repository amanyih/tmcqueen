"use client";

import {
	ArrowLeft,
	Check,
	Copy,
	Globe,
	Lock,
	Share2,
	Volume2,
	VolumeX,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { languageInfo } from "@/features/shared/languages";
import { cn } from "@/lib/utils";
import { ago, templateName, WIN_RULES } from "../rules";
import type { RaceState } from "../types";
import { RaceShareDialog } from "./race-share";
import { RacerAvatar } from "./racer-avatar";

export const STATUS_TEXT: Record<RaceState["status"], string> = {
	WAITING: "Lobby open",
	COUNTDOWN: "Starting",
	RUNNING: "Racing",
	FINISHED: "Race over",
	CANCELLED: "Cancelled",
};
const STATUS_DOT: Record<RaceState["status"], string> = {
	WAITING: "bg-emerald-500",
	COUNTDOWN: "bg-amber-500 animate-pulse",
	RUNNING: "bg-primary animate-pulse",
	FINISHED: "bg-subtle",
	CANCELLED: "bg-subtle",
};

function Row({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
			<dt className="text-muted-foreground">{label}</dt>
			<dd className="text-right">{children}</dd>
		</div>
	);
}

/** Left rail of a race: what it is, who hosts it, how it's won. */
export function RaceSummary({
	race,
	meId,
	sound,
}: {
	race: RaceState;
	meId?: string;
	sound: { enabled: boolean; toggle: () => void };
}) {
	const [copied, setCopied] = useState(false);
	const [sharing, setSharing] = useState(false);
	// A past race has nothing to join: racers share their result instead.
	const over = race.status === "FINISHED" || race.status === "CANCELLED";
	const raced =
		race.status === "FINISHED" && race.results.some((r) => r.userId === meId);
	const rule = WIN_RULES[race.winRule];
	const RuleIcon = rule.icon;
	const copy = () => {
		void navigator.clipboard.writeText(window.location.href).then(() => {
			setCopied(true);
			setTimeout(() => setCopied(false), 1500);
		});
	};
	return (
		<div className="space-y-4">
			<section
				aria-label="Race"
				className="space-y-4 rounded-2xl border bg-card p-4"
			>
				<div className="flex items-center justify-between">
					<Link
						href="/typing/race"
						className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
					>
						<ArrowLeft className="h-3.5 w-3.5" /> Races
					</Link>
					<span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs">
						<span
							className={cn("h-2 w-2 rounded-full", STATUS_DOT[race.status])}
							aria-hidden
						/>
						<span data-testid="race-status">{STATUS_TEXT[race.status]}</span>
					</span>
				</div>
				<div>
					<p className="text-xs font-medium uppercase tracking-wider text-primary">
						{templateName(race.template)}
					</p>
					<h1 className="mt-0.5 break-words text-xl font-semibold leading-tight tracking-tight">
						{race.name}
					</h1>
					{race.description && (
						<p className="mt-1 text-sm text-muted-foreground">
							{race.description}
						</p>
					)}
				</div>
				{race.host.guest ? (
					<div className="flex items-center gap-2.5 rounded-xl bg-muted/50 p-2">
						<RacerAvatar racer={race.host} className="h-8 w-8" />
						<span className="min-w-0 text-sm">
							<span className="block truncate font-medium">
								{race.host.displayName}
							</span>
							<span className="block text-xs text-muted-foreground">
								Host · {race.host.bestWpm ?? 0} wpm best · {race.host.wins ?? 0}{" "}
								{race.host.wins === 1 ? "win" : "wins"}
							</span>
						</span>
					</div>
				) : (
					<Link
						href={`/u/${race.host.username || race.host.id}`}
						className="flex items-center gap-2.5 rounded-xl bg-muted/50 p-2 transition-colors hover:bg-muted"
					>
						<RacerAvatar racer={race.host} className="h-8 w-8" />
						<span className="min-w-0 text-sm">
							<span className="block truncate font-medium">
								{race.host.displayName}
							</span>
							<span className="block text-xs text-muted-foreground">
								Host · {race.host.bestWpm ?? 0} wpm best · {race.host.wins ?? 0}{" "}
								{race.host.wins === 1 ? "win" : "wins"}
							</span>
						</span>
					</Link>
				)}

				<div className="rounded-xl border p-3">
					<p className="flex items-center gap-2 text-sm font-medium">
						<RuleIcon className="h-4 w-4 text-primary" />
						{rule.label}
						{race.winRule === "FIRST_PAST_POST" && (
							<span className="font-mono text-xs text-muted-foreground">
								≥ {race.minAccuracy}%
							</span>
						)}
					</p>
					<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
						{rule.explain}
					</p>
				</div>

				<dl className="divide-y">
					<Row label="Length">{race.subMode} words</Row>
					<Row label="Language">{languageInfo(race.language).name}</Row>
					<Row label="Punctuation">{race.hasPunctuation ? "On" : "Off"}</Row>
					<Row label="Numbers">{race.hasNumbers ? "On" : "Off"}</Row>
					<Row label="Visibility">
						<span className="inline-flex items-center gap-1">
							{race.isPublic ? (
								<Globe className="h-3.5 w-3.5" />
							) : (
								<Lock className="h-3.5 w-3.5" />
							)}
							{race.isPublic ? "Public" : "Invite only"}
						</span>
					</Row>
					<Row label="Created">{ago(race.createdAt)}</Row>
				</dl>

				{!over ? (
					<div className="flex gap-2">
						<button
							type="button"
							onClick={copy}
							className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
						>
							{copied ? (
								<Check className="h-4 w-4 text-emerald-500" />
							) : (
								<Copy className="h-4 w-4" />
							)}
							{copied ? "Link copied" : "Copy link"}
						</button>
						<button
							type="button"
							onClick={sound.toggle}
							aria-label={
								sound.enabled ? "Mute race sounds" : "Unmute race sounds"
							}
							aria-pressed={sound.enabled}
							className="inline-flex items-center justify-center rounded-lg border px-3 transition-colors hover:bg-accent"
						>
							{sound.enabled ? (
								<Volume2 className="h-4 w-4" />
							) : (
								<VolumeX className="h-4 w-4" />
							)}
						</button>
					</div>
				) : raced ? (
					<>
						<button
							type="button"
							onClick={() => setSharing(true)}
							className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
						>
							<Share2 className="h-4 w-4" /> Share result
						</button>
						<RaceShareDialog
							race={race}
							meId={meId}
							open={sharing}
							onOpenChange={setSharing}
						/>
					</>
				) : null}
			</section>
		</div>
	);
}
