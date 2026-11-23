"use client";

import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FriendsPanel } from "@/features/friends/components";
import {
	ActivityChart,
	BadgeGrid,
	EditProfileDialog,
	PersonalBests,
	ProfileHeader,
	ProfileSection,
	RecentPractice,
	RecentRaces,
	tabClass,
	tabListClass,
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
			<main className="container py-8">
				<p className="text-destructive">
					Couldn&apos;t load your profile: {me.error.message}
				</p>
			</main>
		);
	}
	if (!me.data) {
		return (
			<main className="container max-w-5xl space-y-6 py-8">
				<Skeleton className="h-48 w-full" />
				<Skeleton className="h-64 w-full" />
			</main>
		);
	}

	const practice = results.data ?? [];

	return (
		<main className="container max-w-5xl space-y-6 py-8">
			<ProfileHeader
				profile={me.data}
				action={<EditProfileDialog profile={me.data} />}
			/>

			<Tabs defaultValue="overview" className="space-y-6">
				<TabsList className={tabListClass}>
					<TabsTrigger value="overview" className={tabClass}>
						Overview
					</TabsTrigger>
					<TabsTrigger value="friends" className={tabClass}>
						Friends
					</TabsTrigger>
					<TabsTrigger value="badges" className={tabClass}>
						Badges
					</TabsTrigger>
				</TabsList>

				<TabsContent value="overview" className="mt-0 space-y-6">
					<ProfileSection title="Personal bests">
						<PersonalBests rows={bests.data ?? []} />
					</ProfileSection>
					<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
						<ProfileSection
							title={`Speed over your last ${practice.length || ""} tests`}
						>
							{practice.length > 1 ? (
								<WpmChart results={practice} />
							) : (
								<p className="text-sm text-muted-foreground">
									Complete a couple of tests to see your progress.
								</p>
							)}
						</ProfileSection>
						<ProfileSection title="Tests per day (last 30 days)">
							<ActivityChart results={practice} />
						</ProfileSection>
					</div>
					<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
						<ProfileSection title="Recent practice">
							<RecentPractice results={practice.slice(0, 8)} />
						</ProfileSection>
						<ProfileSection title="Recent races">
							<RecentRaces races={races.data ?? []} />
						</ProfileSection>
					</div>
				</TabsContent>

				<TabsContent value="friends" className="mt-0">
					<ProfileSection title="Friends">
						<FriendsPanel />
					</ProfileSection>
				</TabsContent>

				<TabsContent value="badges" className="mt-0">
					<BadgeGrid profile={me.data} />
				</TabsContent>
			</Tabs>
		</main>
	);
}
