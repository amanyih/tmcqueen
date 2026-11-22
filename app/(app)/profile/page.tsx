"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { get } from "@/lib/api-client";

type Me = {
	id: string;
	email: string;
	UserData?: {
		displayName: string;
		avatar: string;
		bio: string;
		xp: number;
		personalBest: number;
		completedTests: number;
		timeSpent: number;
	};
	UserAchievement?: {
		Badge: {
			name: string;
		};
	}[];
};

type Result = {
	id: string;
	wpm: number;
	accuracy: number;
	mode: string;
	submode: number;
	testLanguage: string;
	createdAt: string;
};

type RaceResult = {
	id: string;
	rank: number;
	isWinner: boolean;
	wpm: number;
	completionTime: number | null;
	race: { id: string; name: string; racers: number };
};

export default function ProfilePage() {
	const [me, setMe] = useState<Me | null>(null);
	const [results, setResults] = useState<Result[]>([]);
	const [races, setRaces] = useState<RaceResult[]>([]);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		Promise.all([
			get<Me>("/user/me"),
			get<Result[]>("/result/me?page=0&limit=10"),
			get<RaceResult[]>("/race/results/me"),
		])
			.then(([profile, practiceResults, raceResults]) => {
				setMe(profile);
				setResults(practiceResults);
				setRaces(raceResults);
			})
			.catch((err) => setError(err instanceof Error ? err.message : "Error"));
	}, []);

	if (error) {
		return (
			<main className="container mx-auto py-8">
				<p className="text-destructive">{error}</p>
			</main>
		);
	}

	if (!me) {
		return (
			<main className="container mx-auto py-8">
				<p className="text-muted-foreground">Loading profile...</p>
			</main>
		);
	}

	const userData = me.UserData;
	const name = userData?.displayName || me.email.split("@")[0];

	return (
		<main className="container mx-auto py-8 space-y-8">
			<Card>
				<CardContent className="flex flex-col md:flex-row gap-6 p-6">
					<Avatar className="h-24 w-24">
						<AvatarImage src={userData?.avatar || ""} alt={name} />
						<AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
					</Avatar>
					<div className="space-y-3">
						<div>
							<h1 className="text-3xl font-bold text-primary">{name}</h1>
							<p className="text-muted-foreground">
								{userData?.bio || "No bio yet."}
							</p>
						</div>
						<div className="flex flex-wrap gap-2">
							<Badge>{Math.round(userData?.personalBest || 0)} best WPM</Badge>
							<Badge variant="secondary">
								{userData?.completedTests || 0} tests
							</Badge>
							<Badge variant="outline">{userData?.xp || 0} XP</Badge>
						</div>
					</div>
				</CardContent>
			</Card>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<Card>
					<CardHeader>
						<CardTitle>Recent Practice</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						{results.length === 0 && (
							<p className="text-sm text-muted-foreground">
								No saved tests yet.
							</p>
						)}
						{results.map((result) => (
							<div
								key={result.id}
								className="flex items-center justify-between"
							>
								<div>
									<p className="font-medium">{result.wpm} WPM</p>
									<p className="text-xs text-muted-foreground">
										{result.mode} {result.submode} | {result.testLanguage}
									</p>
								</div>
								<Badge variant="secondary">
									{Math.round(result.accuracy)}%
								</Badge>
							</div>
						))}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Recent Races</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						{races.length === 0 && (
							<p className="text-sm text-muted-foreground">
								No races completed yet.
							</p>
						)}
						{races.map((race) => (
							<Link
								key={race.id}
								href={`/typing/race/${race.race.id}`}
								className="flex items-center justify-between gap-2 hover:underline"
							>
								<p className="truncate font-medium">{race.race.name}</p>
								<Badge variant="outline" className="shrink-0">
									{race.completionTime === null
										? "DNF"
										: `${race.isWinner ? "🏆 " : ""}#${race.rank}/${race.race.racers} · ${Math.round(race.wpm)} wpm`}
								</Badge>
							</Link>
						))}
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Achievements</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-wrap gap-2">
					{me.UserAchievement?.length ? (
						me.UserAchievement.map((achievement) => (
							<Badge key={achievement.Badge.name}>
								{achievement.Badge.name}
							</Badge>
						))
					) : (
						<p className="text-sm text-muted-foreground">
							No achievements yet.
						</p>
					)}
				</CardContent>
			</Card>
		</main>
	);
}
