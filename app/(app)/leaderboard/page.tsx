"use client";

import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { get } from "@/lib/api-client";

type PracticeEntry = {
	rank: number;
	userId: string;
	displayName: string;
	avatar: string;
	wpm: number;
	accuracy: number;
};

type RaceEntry = {
	rank: number;
	userId: string;
	displayName: string;
	avatar: string;
	wins: number;
	completedRaces: number;
};

function LeaderboardRows({
	items,
	type,
}: {
	items: (PracticeEntry | RaceEntry)[];
	type: "practice" | "race";
}) {
	if (items.length === 0) {
		return (
			<p className="p-6 text-center text-sm text-muted-foreground">
				No results yet.
			</p>
		);
	}

	return items.map((entry, index) => (
		<div key={entry.userId}>
			<div className="flex items-center justify-between px-4 py-3">
				<div className="flex items-center gap-4">
					<Avatar>
						<AvatarImage src={entry.avatar} alt={entry.displayName} />
						<AvatarFallback>
							{entry.displayName.charAt(0).toUpperCase()}
						</AvatarFallback>
					</Avatar>
					<div>
						<p className="text-sm font-medium">{entry.displayName}</p>
						<p className="text-xs text-muted-foreground">
							{type === "practice"
								? `${(entry as PracticeEntry).wpm} WPM | ${Math.round(
										(entry as PracticeEntry).accuracy,
									)}%`
								: `${(entry as RaceEntry).wins} wins | ${
										(entry as RaceEntry).completedRaces
									} finished`}
						</p>
					</div>
				</div>
				<Badge variant="secondary" className="text-xs">
					Rank {entry.rank}
				</Badge>
			</div>
			{index < items.length - 1 && <Separator />}
		</div>
	));
}

export default function LeaderboardPage() {
	const [timeMode, setTimeMode] = useState<PracticeEntry[]>([]);
	const [wordMode, setWordMode] = useState<PracticeEntry[]>([]);
	const [racing, setRacing] = useState<RaceEntry[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		Promise.all([
			get<PracticeEntry[]>(
				"/result/leaderboard?mode=TIME&submode=30&language=english",
			),
			get<PracticeEntry[]>(
				"/result/leaderboard?mode=WORDS&submode=25&language=english",
			),
			get<RaceEntry[]>("/race/leaderboard"),
		])
			.then(([timeResults, wordResults, raceResults]) => {
				setTimeMode(timeResults);
				setWordMode(wordResults);
				setRacing(raceResults);
			})
			.catch((err) => setError(err instanceof Error ? err.message : "Error"))
			.finally(() => setLoading(false));
	}, []);

	return (
		<main className="container mx-auto py-12 px-4 lg:px-8 space-y-8">
			<header className="text-center space-y-2">
				<h1 className="text-4xl font-bold text-primary tracking-tight">
					Leaderboard
				</h1>
				<p className="text-muted-foreground">
					Practice ranks use best matching WPM. Race ranks use wins.
				</p>
			</header>

			{loading && (
				<p className="text-center text-sm text-muted-foreground">
					Loading leaderboard...
				</p>
			)}
			{error && <p className="text-center text-sm text-destructive">{error}</p>}

			<Tabs defaultValue="practice" className="w-full">
				<TabsList className="flex justify-center space-x-4 bg-card rounded-lg p-2">
					<TabsTrigger value="practice">Practice</TabsTrigger>
					<TabsTrigger value="racing">Racing</TabsTrigger>
				</TabsList>

				<TabsContent value="practice" className="mt-6">
					<Tabs defaultValue="time">
						<TabsList className="flex justify-center space-x-4 mb-4">
							<TabsTrigger value="time">Time Mode</TabsTrigger>
							<TabsTrigger value="words">Words Mode</TabsTrigger>
						</TabsList>
						<TabsContent value="time">
							<Card>
								<CardContent>
									<LeaderboardRows items={timeMode} type="practice" />
								</CardContent>
							</Card>
						</TabsContent>
						<TabsContent value="words">
							<Card>
								<CardContent>
									<LeaderboardRows items={wordMode} type="practice" />
								</CardContent>
							</Card>
						</TabsContent>
					</Tabs>
				</TabsContent>

				<TabsContent value="racing" className="space-y-4 mt-6">
					<Card>
						<CardContent>
							<LeaderboardRows items={racing} type="race" />
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</main>
	);
}
