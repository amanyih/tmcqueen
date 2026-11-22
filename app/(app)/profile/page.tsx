"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FriendsPanel } from "@/features/friends/components";
import {
	ActivityChart,
	BadgeGrid,
	EditProfileDialog,
	PersonalBests,
	ProfileHeader,
	RecentPractice,
	RecentRaces,
	WpmChart,
} from "@/features/profile/components";
import type {
	PersonalBestRow,
	PracticeResult,
	Profile,
	RaceHistoryRow,
} from "@/features/profile/types";
import { get } from "@/lib/api-client";

export default function ProfilePage() {
	const me = useQuery({
		queryKey: ["me"],
		queryFn: () => get<Profile>("/user/me"),
	});
	const results = useQuery({
		queryKey: ["me", "results"],
		queryFn: () => get<PracticeResult[]>("/result/me?page=0&limit=100"),
	});
	const bests = useQuery({
		queryKey: ["me", "bests"],
		queryFn: () => get<PersonalBestRow[]>("/result/me/bests"),
	});
	const races = useQuery({
		queryKey: ["me", "races"],
		queryFn: () => get<RaceHistoryRow[]>("/race/results/me?limit=10"),
	});

	if (me.error) {
		return (
			<main className="container mx-auto px-4 py-8">
				<p className="text-destructive">
					Couldn&apos;t load your profile: {me.error.message}
				</p>
			</main>
		);
	}
	if (!me.data) {
		return (
			<main className="container mx-auto space-y-6 px-4 py-8">
				<Skeleton className="h-48 w-full" />
				<Skeleton className="h-64 w-full" />
			</main>
		);
	}

	const practice = results.data ?? [];

	return (
		<main className="container mx-auto space-y-6 px-4 py-8">
			<ProfileHeader
				profile={me.data}
				action={<EditProfileDialog profile={me.data} />}
			/>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>
							Speed over your last {practice.length || ""} tests
						</CardTitle>
					</CardHeader>
					<CardContent>
						{practice.length > 1 ? (
							<WpmChart results={practice} />
						) : (
							<p className="text-sm text-muted-foreground">
								Complete a couple of tests to see your progress.
							</p>
						)}
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Tests per day (last 30 days)</CardTitle>
					</CardHeader>
					<CardContent>
						<ActivityChart results={practice} />
					</CardContent>
				</Card>
			</div>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
				<Card>
					<CardHeader>
						<CardTitle>Personal bests</CardTitle>
					</CardHeader>
					<CardContent>
						<PersonalBests rows={bests.data ?? []} />
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Recent practice</CardTitle>
					</CardHeader>
					<CardContent>
						<RecentPractice results={practice.slice(0, 8)} />
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Recent races</CardTitle>
					</CardHeader>
					<CardContent>
						<RecentRaces races={races.data ?? []} />
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Friends</CardTitle>
				</CardHeader>
				<CardContent>
					<FriendsPanel />
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Badges</CardTitle>
				</CardHeader>
				<CardContent>
					<BadgeGrid profile={me.data} />
				</CardContent>
			</Card>
		</main>
	);
}
