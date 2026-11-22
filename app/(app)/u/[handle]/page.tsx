"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FriendButton } from "@/features/friends/components";
import { BadgeGrid, ProfileHeader } from "@/features/profile/components";
import type { Profile } from "@/features/profile/types";
import { get } from "@/lib/api-client";
import { useAuthStore } from "@/store";

/** Public racer profile by @username or id (no login required). */
export default function PublicProfilePage() {
	const { handle } = useParams<{ handle: string }>();
	const key = decodeURIComponent(handle).replace(/^@/, "");
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const myId = useAuthStore((s) => s.user?.id);
	const profile = useQuery({
		queryKey: ["profile", key],
		queryFn: () => get<Profile>(`/user/${encodeURIComponent(key)}`),
	});

	if (profile.error) {
		return (
			<main className="container mx-auto px-4 py-8">
				<p className="text-muted-foreground">This racer could not be found.</p>
			</main>
		);
	}
	if (!profile.data) {
		return (
			<main className="container mx-auto px-4 py-8">
				<Skeleton className="h-48 w-full" />
			</main>
		);
	}

	const isMe = myId === profile.data.id;
	return (
		<main className="container mx-auto space-y-6 px-4 py-8">
			<ProfileHeader
				profile={profile.data}
				action={
					signedIn && !isMe ? (
						<FriendButton
							userId={profile.data.id}
							username={profile.data.username}
						/>
					) : undefined
				}
			/>
			<Card>
				<CardHeader>
					<CardTitle>Badges</CardTitle>
				</CardHeader>
				<CardContent>
					<BadgeGrid profile={profile.data} />
				</CardContent>
			</Card>
		</main>
	);
}
