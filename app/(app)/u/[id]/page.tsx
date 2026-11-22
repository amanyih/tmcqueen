"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BadgeGrid, ProfileHeader } from "@/features/profile/components";
import type { Profile } from "@/features/profile/types";
import { get } from "@/lib/api-client";

/** Public racer profile (no login required). */
export default function PublicProfilePage() {
	const { id } = useParams<{ id: string }>();
	const profile = useQuery({
		queryKey: ["profile", id],
		queryFn: () => get<Profile>(`/user/${id}`),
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

	return (
		<main className="container mx-auto space-y-6 px-4 py-8">
			<ProfileHeader profile={profile.data} />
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
