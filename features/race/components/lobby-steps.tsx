"use client";

import { Play, Settings2, UserPlus } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { describeRace, templateName, WIN_RULES } from "../rules";
import type { RaceState } from "../types";

/** Jump to a lobby panel and focus its first field. */
export function focusPanel(id: string) {
	const el = document.getElementById(id);
	if (!el) return;
	el.scrollIntoView({ behavior: "smooth", block: "center" });
	const field =
		el.querySelector<HTMLElement>("input:not([disabled])") ??
		el.querySelector<HTMLElement>("button:not([disabled])");
	field?.focus({ preventScroll: true });
}

function Step({
	n,
	title,
	done,
	children,
	action,
}: {
	n: number;
	title: string;
	done?: boolean;
	children: ReactNode;
	action: ReactNode;
}) {
	return (
		<li className="flex min-w-0 flex-col gap-3 p-4 md:p-5">
			<div className="flex items-center gap-2.5">
				<span
					className={cn(
						"flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs",
						done
							? "bg-primary text-primary-foreground"
							: "bg-muted text-foreground",
					)}
				>
					{n}
				</span>
				<h2 className="text-sm font-semibold">{title}</h2>
			</div>
			<div className="min-h-[2.5rem] text-sm text-muted-foreground">
				{children}
			</div>
			<div className="mt-auto">{action}</div>
		</li>
	);
}

/** The lobby at a glance: set up → invite → start, each one click away. */
export function LobbySteps({
	race,
	meId,
	onStart,
}: {
	race: RaceState;
	meId?: string;
	onStart: () => void;
}) {
	const isHost = race.host.id === meId;
	const racers = race.participants.length;
	const invited = race.invitedUsers.filter(
		(id) => !race.participants.some((p) => p.id === id),
	).length;
	const enough = racers >= 2;
	const rule = WIN_RULES[race.winRule];

	return (
		<ol
			aria-label="Lobby steps"
			className="grid grid-cols-1 divide-y rounded-2xl border bg-card md:grid-cols-3 md:divide-x md:divide-y-0"
		>
			<Step
				n={1}
				title="Set up"
				done
				action={
					<Button
						variant="outline"
						size="sm"
						className="w-full"
						onClick={() => focusPanel("race-setup")}
					>
						<Settings2 className="mr-2 h-4 w-4" />
						{isHost ? "Change setup" : "See setup"}
					</Button>
				}
			>
				<p className="font-medium text-foreground">
					{templateName(race.template)} · {rule.label}
				</p>
				<p>{describeRace(race)}</p>
			</Step>
			<Step
				n={2}
				title="Invite"
				done={racers > 1 || invited > 0}
				action={
					<Button
						variant={enough ? "outline" : "default"}
						size="sm"
						className="w-full"
						onClick={() => focusPanel("race-invite")}
					>
						<UserPlus className="mr-2 h-4 w-4" /> Invite friends
					</Button>
				}
			>
				<p className="font-medium text-foreground">
					{racers} racer{racers === 1 ? "" : "s"} in
					{invited > 0 && ` · ${invited} invited`}
				</p>
				<p>Friends, any @username, or the link.</p>
			</Step>
			<Step
				n={3}
				title="Start"
				done={false}
				action={
					isHost ? (
						<Button
							size="sm"
							className="w-full"
							disabled={!enough}
							onClick={onStart}
						>
							<Play className="mr-2 h-4 w-4" /> Start race
						</Button>
					) : (
						<Button size="sm" variant="outline" className="w-full" disabled>
							Waiting for the host
						</Button>
					)
				}
			>
				<p className="font-medium text-foreground">
					{enough
						? isHost
							? "Ready when you are"
							: `${race.host.displayName} starts the race`
						: "Waiting for 1 more racer"}
				</p>
				<p>3 · 2 · 1 · GO, then everyone types the same text.</p>
			</Step>
		</ol>
	);
}
