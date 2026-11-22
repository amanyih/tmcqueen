"use client";

import { useQuery } from "@tanstack/react-query";
import { Trophy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	type Language,
	languages,
	subModesByMode,
} from "@/features/practice/search-params";
import { RacerAvatar } from "@/features/race/components";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import type { ModeType } from "@/types";

type PracticeEntry = {
	rank: number;
	userId: string;
	username?: string;
	displayName: string;
	avatar: string;
	wpm: number;
	accuracy: number;
};

type RaceEntry = {
	rank: number;
	userId: string;
	username?: string;
	displayName: string;
	avatar: string;
	wins: number;
	completedRaces: number;
};

type Row = {
	rank: number;
	userId: string;
	username?: string;
	displayName: string;
	avatar: string;
	primary: string;
	secondary: string;
};

function Rows({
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
			<div className="space-y-3 p-4">
				{[0, 1, 2].map((i) => (
					<Skeleton key={i} className="h-10 w-full" />
				))}
			</div>
		);
	}
	if (error) {
		return (
			<p className="p-6 text-center text-sm text-destructive">
				Couldn&apos;t load this leaderboard: {error.message}
			</p>
		);
	}
	if (!rows?.length) {
		return (
			<p className="p-6 text-center text-sm text-muted-foreground">{empty}</p>
		);
	}

	return (
		<ol className="divide-y divide-border">
			{rows.map((row) => (
				<li
					key={row.userId}
					className={cn(
						"flex items-center gap-4 px-4 py-3",
						row.userId === meId && "bg-primary/5",
					)}
				>
					<span className="w-8 text-center font-semibold tabular-nums">
						{row.rank <= 3 ? (
							<Trophy
								className={cn(
									"mx-auto h-4 w-4",
									["text-yellow-500", "text-slate-400", "text-amber-700"][
										row.rank - 1
									],
								)}
								aria-label={`Rank ${row.rank}`}
							/>
						) : (
							row.rank
						)}
					</span>
					<RacerAvatar racer={row} />
					<Link
						href={`/u/${row.username || row.userId}`}
						className="flex-1 truncate font-medium hover:underline"
					>
						{row.displayName}
						{row.userId === meId && (
							<span className="ml-1 text-xs text-muted-foreground">(you)</span>
						)}
					</Link>
					<span className="text-right">
						<span className="block font-semibold tabular-nums">
							{row.primary}
						</span>
						<span className="block text-xs text-muted-foreground">
							{row.secondary}
						</span>
					</span>
				</li>
			))}
		</ol>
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
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-center gap-3">
				<ToggleGroup
					type="single"
					value={mode}
					onValueChange={(value) => {
						if (!value) return;
						setMode(value as ModeType);
						setSubMode(value === "time" ? 30 : 25);
					}}
				>
					<ToggleGroupItem value="time" className="border border-border">
						Time
					</ToggleGroupItem>
					<ToggleGroupItem value="words" className="border border-border">
						Words
					</ToggleGroupItem>
				</ToggleGroup>
				<ToggleGroup
					type="single"
					value={String(subMode)}
					onValueChange={(value) => value && setSubMode(Number(value))}
				>
					{subModesByMode[mode].map((value) => (
						<ToggleGroupItem
							key={value}
							value={String(value)}
							className="border border-border"
							aria-label={`${value} ${mode === "time" ? "seconds" : "words"}`}
						>
							{value}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
				<select
					aria-label="Language"
					value={language}
					onChange={(event) => setLanguage(event.target.value as Language)}
					className="h-10 rounded-md border border-input bg-background px-3 text-sm"
				>
					{languages.map((lang) => (
						<option key={lang.value} value={lang.value}>
							{lang.label}
						</option>
					))}
				</select>
			</div>
			<Card>
				<CardContent className="p-0">
					<Rows
						isLoading={query.isLoading}
						error={query.error}
						empty="No results for this test yet — be the first!"
						rows={query.data?.map((entry) => ({
							...entry,
							primary: `${Math.round(entry.wpm)} WPM`,
							secondary: `${entry.accuracy.toFixed(1)}% accuracy`,
						}))}
					/>
				</CardContent>
			</Card>
		</div>
	);
}

function RaceBoard() {
	const query = useQuery({
		queryKey: ["leaderboard", "race"],
		queryFn: () => get<RaceEntry[]>("/race/leaderboard?limit=50"),
	});
	return (
		<Card>
			<CardContent className="p-0">
				<Rows
					isLoading={query.isLoading}
					error={query.error}
					empty="No races finished yet."
					rows={query.data?.map((entry) => ({
						...entry,
						primary: `${entry.wins} ${entry.wins === 1 ? "win" : "wins"}`,
						secondary: `${entry.completedRaces} races finished`,
					}))}
				/>
			</CardContent>
		</Card>
	);
}

export default function LeaderboardPage() {
	return (
		<main className="container mx-auto max-w-3xl space-y-8 px-4 py-12">
			<header className="space-y-2 text-center">
				<h1 className="text-4xl font-bold tracking-tight text-primary">
					Leaderboard
				</h1>
				<p className="text-muted-foreground">
					Practice ranks each racer by their best result for a test. Race ranks
					count wins.
				</p>
			</header>

			<Tabs defaultValue="practice" className="w-full">
				<TabsList className="mx-auto grid w-full max-w-xs grid-cols-2">
					<TabsTrigger value="practice">Practice</TabsTrigger>
					<TabsTrigger value="racing">Racing</TabsTrigger>
				</TabsList>
				<TabsContent value="practice" className="mt-6">
					<PracticeBoard />
				</TabsContent>
				<TabsContent value="racing" className="mt-6">
					<RaceBoard />
				</TabsContent>
			</Tabs>
		</main>
	);
}
