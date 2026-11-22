"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FriendButton } from "@/features/friends/components";
import {
	BadgeGrid,
	tabClass,
	tabListClass,
} from "@/features/profile/components";
import { ProfileDashboard } from "@/features/profile/components/dashboard/profile-dashboard";
import { IdentityCard } from "@/features/profile/components/identity-card";
import type { Profile } from "@/features/profile/types";
import { get } from "@/lib/api-client";
import { useAuthStore } from "@/store";

/** Public profile by @username or id (no login required). */
export default function PublicProfilePage() {
	const { handle } = useParams<{ handle: string }>();
	const key = decodeURIComponent(handle).replace(/^@/, "");
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const myId = useAuthStore((s) => s.user?.id);
	const [tab, setTab] = useState("dashboard");
	const profile = useQuery({
		queryKey: ["profile", key],
		queryFn: () => get<Profile>(`/user/${encodeURIComponent(key)}`),
	});

	if (profile.error) {
		return (
			<main className="container py-8">
				<p className="text-muted-foreground">This typist could not be found.</p>
			</main>
		);
	}

	const data = profile.data;
	const isMe = !!data && myId === data.id;
	const slug = data?.username ?? key;
	return (
		<main className="container flex-grow py-6 md:py-8">
			<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
				<aside className="lg:sticky lg:top-20 lg:self-start">
					{data ? (
						<IdentityCard
							profile={data}
							historyHref={`/u/${slug}/history`}
							onBadges={() => setTab("badges")}
							action={
								signedIn && !isMe ? (
									<FriendButton userId={data.id} username={data.username} />
								) : undefined
							}
						/>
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
					</TabsList>
					<TabsContent value="dashboard" className="mt-0">
						<ProfileDashboard
							who={{ handle: key }}
							canDrill={false}
							racesHref={`/u/${slug}/history?tab=races`}
						/>
					</TabsContent>
					<TabsContent value="badges" className="mt-0">
						{data && <BadgeGrid profile={data} />}
					</TabsContent>
				</Tabs>
			</div>
		</main>
	);
}
