"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VerifyCard } from "@/features/account/verify";
import { FriendsPanel } from "@/features/friends/components";
import {
	BadgeGrid,
	EditProfileDialog,
	ProfileSection,
	tabClass,
	tabListClass,
} from "@/features/profile/components";
import { ProfileDashboard } from "@/features/profile/components/dashboard/profile-dashboard";
import { IdentityCard } from "@/features/profile/components/identity-card";
import type { Profile } from "@/features/profile/types";
import { get } from "@/lib/api-client";

export default function ProfilePage() {
	const me = useQuery({
		queryKey: ["me"],
		queryFn: () => get<Profile>("/user/me"),
	});
	const [tab, setTab] = useState("dashboard");

	if (me.error) {
		return (
			<main className="container py-8">
				<p className="text-destructive">
					Couldn&apos;t load your profile: {me.error.message}
				</p>
			</main>
		);
	}

	return (
		<main className="container flex-grow py-6 md:py-8">
			<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
				<aside
					className="lg:sticky lg:top-20 lg:self-start"
					data-tour="profile"
				>
					{me.data ? (
						<div className="space-y-4">
							<IdentityCard
								profile={me.data}
								action={<EditProfileDialog profile={me.data} />}
								historyHref="/profile/history"
								onBadges={() => setTab("badges")}
							/>
							{me.data.verified === false && <VerifyCard />}
						</div>
					) : (
						<Skeleton className="h-[30rem] w-full rounded-2xl" />
					)}
				</aside>

				<Tabs value={tab} onValueChange={setTab} className="min-w-0 space-y-5">
					<TabsList className={tabListClass}>
						<TabsTrigger value="dashboard" className={tabClass}>
							Dashboard
						</TabsTrigger>
						<TabsTrigger value="badges" className={tabClass}>
							Badges
						</TabsTrigger>
						<TabsTrigger value="friends" className={tabClass}>
							Friends
						</TabsTrigger>
					</TabsList>
					<TabsContent value="dashboard" className="mt-0">
						<ProfileDashboard
							who="me"
							canDrill
							racesHref="/profile/history?tab=races"
						/>
					</TabsContent>
					<TabsContent value="badges" className="mt-0">
						{me.data && <BadgeGrid profile={me.data} showProgress />}
					</TabsContent>
					<TabsContent value="friends" className="mt-0">
						<ProfileSection title="Friends">
							<FriendsPanel />
						</ProfileSection>
					</TabsContent>
				</Tabs>
			</div>
		</main>
	);
}
