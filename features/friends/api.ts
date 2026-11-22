"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { del, get, post } from "@/lib/api-client";

export type Player = {
	id: string;
	username: string;
	displayName: string;
	avatar: string;
};

export type FriendEntry = { friendshipId: string; since: string; user: Player };

export type FriendList = {
	friends: FriendEntry[];
	incoming: FriendEntry[];
	outgoing: FriendEntry[];
};

export type Relationship =
	| { status: "none" | "self" }
	| { status: "friends" | "incoming" | "outgoing"; friendshipId: string };

export const friendKeys = {
	all: ["friends"] as const,
	with: (userId: string) => ["friends", "with", userId] as const,
};

export function useFriends(enabled = true) {
	return useQuery({
		queryKey: friendKeys.all,
		queryFn: () => get<FriendList>("/friend"),
		enabled,
	});
}

export function useRelationship(userId: string | undefined, enabled: boolean) {
	return useQuery({
		queryKey: friendKeys.with(userId ?? ""),
		queryFn: () => get<Relationship>(`/friend/with/${userId}`),
		enabled: enabled && Boolean(userId),
	});
}

/** Friend actions; every one refreshes lists and relationship lookups. */
export function useFriendActions() {
	const queryClient = useQueryClient();
	const onSettled = () =>
		queryClient.invalidateQueries({ queryKey: friendKeys.all });
	const onError = (error: Error) => toast.error(error.message);

	return {
		request: useMutation({
			mutationFn: (username: string) =>
				post<{ username: string }, Relationship>("/friend/request", {
					username,
				}),
			onSuccess: (rel) =>
				toast.success(
					rel.status === "friends" ? "You're now friends" : "Request sent",
				),
			onError,
			onSettled,
		}),
		accept: useMutation({
			mutationFn: (friendshipId: string) =>
				post<object, Relationship>(`/friend/${friendshipId}/accept`, {}),
			onSuccess: () => toast.success("You're now friends"),
			onError,
			onSettled,
		}),
		remove: useMutation({
			mutationFn: (friendshipId: string) => del(`/friend/${friendshipId}`),
			onError,
			onSettled,
		}),
	};
}
