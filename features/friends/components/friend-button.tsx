"use client";

import { Check, UserCheck, UserMinus, UserPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFriendActions, useRelationship } from "../api";

/** Add / Requested / Accept / Friends control for another player's profile. */
export function FriendButton({
	userId,
	username,
}: {
	userId: string;
	username: string;
}) {
	const rel = useRelationship(userId, true);
	const { request, accept, remove } = useFriendActions();
	const busy = request.isPending || accept.isPending || remove.isPending;

	if (!rel.data || rel.data.status === "self") return null;
	const data = rel.data;

	switch (data.status) {
		case "none":
			return (
				<Button disabled={busy} onClick={() => request.mutate(username)}>
					<UserPlus className="mr-2 h-4 w-4" /> Add friend
				</Button>
			);
		case "outgoing":
			return (
				<Button
					variant="outline"
					disabled={busy}
					onClick={() => remove.mutate(data.friendshipId)}
				>
					<X className="mr-2 h-4 w-4" /> Cancel request
				</Button>
			);
		case "incoming":
			return (
				<div className="flex gap-2">
					<Button
						disabled={busy}
						onClick={() => accept.mutate(data.friendshipId)}
					>
						<Check className="mr-2 h-4 w-4" /> Accept
					</Button>
					<Button
						variant="outline"
						disabled={busy}
						onClick={() => remove.mutate(data.friendshipId)}
					>
						Decline
					</Button>
				</div>
			);
		case "friends":
			return (
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="outline" disabled={busy}>
							<UserCheck className="mr-2 h-4 w-4" /> Friends
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem onSelect={() => remove.mutate(data.friendshipId)}>
							<UserMinus className="mr-2 h-4 w-4" /> Remove friend
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			);
	}
}
