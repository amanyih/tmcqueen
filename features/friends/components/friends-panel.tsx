"use client";

import { Check, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { type FriendEntry, useFriendActions, useFriends } from "../api";
import { PlayerRow } from "./player-row";

function Section({
	title,
	entries,
	children,
}: {
	title: string;
	entries: FriendEntry[];
	children: (entry: FriendEntry) => React.ReactNode;
}) {
	if (!entries.length) return null;
	return (
		<section>
			<h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
				{title} · {entries.length}
			</h3>
			<ul className="divide-y divide-border">
				{entries.map((entry) => (
					<PlayerRow key={entry.friendshipId} player={entry.user}>
						{children(entry)}
					</PlayerRow>
				))}
			</ul>
		</section>
	);
}

/** Your friends, pending requests, and adding someone by exact @username. */
export function FriendsPanel() {
	const list = useFriends();
	const { request, accept, remove } = useFriendActions();
	const [username, setUsername] = useState("");

	return (
		<div className="space-y-5">
			<form
				className="flex gap-2"
				onSubmit={(event) => {
					event.preventDefault();
					const value = username.trim().replace(/^@/, "");
					if (!value) return;
					request.mutate(value, { onSuccess: () => setUsername("") });
				}}
			>
				<Input
					aria-label="Friend's username"
					placeholder="Add by exact @username"
					value={username}
					onChange={(event) => setUsername(event.target.value)}
					autoCapitalize="none"
					autoCorrect="off"
				/>
				<Button type="submit" disabled={request.isPending || !username.trim()}>
					<UserPlus className="mr-2 h-4 w-4" /> Add
				</Button>
			</form>

			{list.isLoading && <Skeleton className="h-24 w-full" />}
			{list.error && (
				<p className="text-sm text-destructive">Couldn&apos;t load friends.</p>
			)}
			{list.data && (
				<>
					<Section title="Requests" entries={list.data.incoming}>
						{(entry) => (
							<div className="flex gap-1">
								<Button
									size="icon"
									variant="ghost"
									aria-label={`Accept @${entry.user.username}`}
									onClick={() => accept.mutate(entry.friendshipId)}
								>
									<Check className="h-4 w-4" />
								</Button>
								<Button
									size="icon"
									variant="ghost"
									aria-label={`Decline @${entry.user.username}`}
									onClick={() => remove.mutate(entry.friendshipId)}
								>
									<X className="h-4 w-4" />
								</Button>
							</div>
						)}
					</Section>
					<Section title="Friends" entries={list.data.friends}>
						{(entry) => (
							<Button
								size="sm"
								variant="ghost"
								className="text-muted-foreground"
								onClick={() => remove.mutate(entry.friendshipId)}
								aria-label={`Remove @${entry.user.username}`}
							>
								Remove
							</Button>
						)}
					</Section>
					<Section title="Sent" entries={list.data.outgoing}>
						{(entry) => (
							<Button
								size="sm"
								variant="ghost"
								className="text-muted-foreground"
								onClick={() => remove.mutate(entry.friendshipId)}
								aria-label={`Cancel request to @${entry.user.username}`}
							>
								Cancel
							</Button>
						)}
					</Section>
					{!list.data.friends.length &&
						!list.data.incoming.length &&
						!list.data.outgoing.length && (
							<p className="text-sm text-muted-foreground">
								No friends yet. Add someone by their @username, or from their
								profile.
							</p>
						)}
				</>
			)}
		</div>
	);
}
