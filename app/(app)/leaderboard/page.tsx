"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
	type Language,
	subModesByMode,
} from "@/features/practice/search-params";
import { RacerAvatar } from "@/features/race/components";
import { Segmented } from "@/features/shared/components/choice";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import type { ModeType } from "@/types";

type Entry = {
	rank: number;
	userId: string;
	username?: string;
	displayName: string;
	avatar: string;
};

type PracticeEntry = Entry & {
	wpm: number;
	accuracy: number;
	createdAt: string;
};

type RaceEntry = Entry & { wins: number; completedRaces: number };

type Row = Entry & {
	value: number;
	unit: string;
	details: string[];
};

const placeTone = ["text-gold", "text-silver", "text-bronze"];
const placeBar = ["bg-gold", "bg-silver", "bg-bronze"];

function Podium({ rows, meId }: { rows: Row[]; meId?: string }) {
	const order = [1, 0, 2].filter((i) => rows[i]);
	return (
		<ol className="grid gap-3 sm:grid-cols-3" aria-label="Top three">
			{order.map((i) => {
				const row = rows[i];
				return (
					<li
						key={row.userId}
						className={cn(
							"relative overflow-hidden rounded-xl border bg-card p-4",
							i === 0 && "sm:-translate-y-2",
							row.userId === meId && "border-primary/40",
						)}
					>
						<span
							className={cn("absolute inset-x-0 top-0 h-1", placeBar[i])}
							aria-hidden
						/>
						<div className="flex items-center gap-3">
							<span className={cn("font-mono text-sm", placeTone[i])}>
								{i + 1}
							</span>
							<RacerAvatar racer={row} className="h-9 w-9" />
							<Link
								href={`/u/${row.username || row.userId}`}
								className="min-w-0 flex-1"
							>
								<span className="block truncate font-medium hover:underline">
									{row.displayName}
									{row.userId === meId && (
										<span className="ml-1 text-xs font-normal text-subtle">
											you
										</span>
									)}
								</span>
								{row.username && (
									<span className="block truncate text-xs text-muted-foreground">
										@{row.username}
									</span>
								)}
							</Link>
						</div>
						<p className="mt-4 font-mono text-3xl tabular-nums">
							{row.value}
							<span className="ml-1 text-sm text-muted-foreground">
								{row.unit}
							</span>
						</p>
						<p className="mt-1 text-xs text-muted-foreground">
							{row.details.join(" · ")}
						</p>
					</li>
				);
			})}
		</ol>
	);
}

function Board({
	rows,
	isLoading,
	error,
	empty,
}: {
	rows?: Row[];
	isLoading: boolean;
	error: Error | null;
	empty: string;
}) {
	const meId = useAuthStore((s) => s.user?.id);

	if (isLoading) {
		return (
			<div className="space-y-3">
				<div className="grid gap-3 sm:grid-cols-3">
					{[0, 1, 2].map((i) => (
						<Skeleton key={i} className="h-32" />
					))}
				</div>
				<Skeleton className="h-48" />
			</div>
		);
	}
	if (error) {
		return (
			<p className="rounded-xl border p-6 text-center text-sm text-destructive">
				Couldn&apos;t load this leaderboard: {error.message}
			</p>
		);
	}
	if (!rows?.length) {
		return (
			<div className="rounded-xl border border-dashed p-10 text-center">
				<p className="font-medium">Nobody here yet</p>
				<p className="mt-1 text-sm text-muted-foreground">{empty}</p>
			</div>
		);
	}

	const rest = rows.slice(3);
	return (
		<div className="space-y-4">
			<Podium rows={rows.slice(0, 3)} meId={meId} />
			{rest.length > 0 && (
				<ol className="divide-y overflow-hidden rounded-xl border bg-card">
					{rest.map((row) => (
						<li
							key={row.userId}
							className={cn(
								"grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-4 py-2.5",
								row.userId === meId && "bg-primary/[0.06]",
							)}
						>
							<span className="font-mono text-sm tabular-nums text-subtle">
								{row.rank}
							</span>
							<Link
								href={`/u/${row.username || row.userId}`}
								className="flex min-w-0 items-center gap-3"
							>
								<RacerAvatar racer={row} className="h-7 w-7" />
								<span className="truncate text-sm hover:underline">
									{row.displayName}
									{row.userId === meId && (
										<span className="ml-1 text-xs text-subtle">you</span>
									)}
								</span>
							</Link>
							<span className="flex items-baseline gap-4 text-right">
								<span className="hidden text-xs text-muted-foreground sm:inline">
									{row.details.join(" · ")}
								</span>
								<span className="w-20 font-mono tabular-nums">
									{row.value}
									<span className="ml-1 text-xs text-muted-foreground">
										{row.unit}
									</span>
								</span>
							</span>
						</li>
					))}
				</ol>
			)}
		</div>
	);
}

function PracticeBoard() {
	const [mode, setMode] = useState<ModeType>("time");
	const [subMode, setSubMode] = useState<number>(30);
	const [language, setLanguage] = useState<Language>("english");

	const query = useQuery({
		queryKey: ["leaderboard", "practice", mode, subMode, language],
		queryFn: () =>
			get<PracticeEntry[]>(
				`/result/leaderboard?mode=${mode.toUpperCase()}&submode=${subMode}&language=${language}`,
			),
	});

	return (
		<div className="space-y-5">
			<div className="flex flex-wrap items-center gap-2">
				<Segmented
					label="Test type"
					value={mode}
					options={[
						{ value: "time" as ModeType, label: "Timed" },
						{ value: "words" as ModeType, label: "Words" },
					]}
					onChange={(value) => {
						setMode(value);
						setSubMode(value === "time" ? 30 : 25);
					}}
				/>
				<Segmented
					label="Test length"
					value={subMode}
					options={subModesByMode[mode].map((value) => ({
						value: value as number,
						label: mode === "time" ? `${value}s` : `${value} words`,
					}))}
					onChange={setSubMode}
				/>
				<Segmented
					label="Language"
					value={language}
					options={[
						{ value: "english" as Language, label: "English" },
						{ value: "amharic" as Language, label: "Amharic" },
					]}
					onChange={setLanguage}
				/>
			</div>
			<Board
				isLoading={query.isLoading}
				error={query.error}
				empty="No results for this test yet — set the first time."
				rows={query.data?.map((entry) => ({
					...entry,
					value: Math.round(entry.wpm),
					unit: "wpm",
					details: [
						`${entry.accuracy.toFixed(1)}% accuracy`,
						new Date(entry.createdAt).toLocaleDateString(),
					],
				}))}
			/>
		</div>
	);
}

function RaceBoard() {
	const query = useQuery({
		queryKey: ["leaderboard", "race"],
		queryFn: () => get<RaceEntry[]>("/race/leaderboard?limit=50"),
	});
	return (
		<Board
			isLoading={query.isLoading}
			error={query.error}
			empty="No races finished yet."
			rows={query.data?.map((entry) => ({
				...entry,
				value: entry.wins,
				unit: entry.wins === 1 ? "win" : "wins",
				details: [`${entry.completedRaces} races finished`],
			}))}
		/>
	);
}

export default function LeaderboardPage() {
	const [board, setBoard] = useState<"practice" | "racing">("practice");
	return (
		<main className="container max-w-4xl space-y-8 py-10">
			<header className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">Leaderboard</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						{board === "practice"
							? "Each racer's best result for the chosen test."
							: "Most race wins."}
					</p>
				</div>
				<Segmented
					label="Board"
					value={board}
					options={[
						{ value: "practice" as const, label: "Practice" },
						{ value: "racing" as const, label: "Racing" },
					]}
					onChange={setBoard}
				/>
			</header>
			{board === "practice" ? <PracticeBoard /> : <RaceBoard />}
		</main>
	);
}
