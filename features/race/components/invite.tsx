"use client";

import { Loader2, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { get } from "@/lib/api-client";
import type { RaceProfile } from "../types";
import { RacerAvatar } from "./racer-avatar";

type Props = {
	value: RaceProfile[];
	onChange: (users: RaceProfile[]) => void;
	max?: number;
};

type InviteSearch = { friends: RaceProfile[]; exact: RaceProfile | null };

/**
 * Pick who to invite: your friends (filtered as you type), or anyone whose
 * exact @username you enter. Strangers never show up from partial names.
 */
export function Invite({ value, onChange, max = 20 }: Props) {
	const [query, setQuery] = useState("");
	const [results, setResults] = useState<InviteSearch | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const q = query.trim().replace(/^@/, "");
		setLoading(true);
		let active = true;
		const timer = setTimeout(
			() => {
				get<InviteSearch>(
					`/user/invite-search?q=${encodeURIComponent(q)}&limit=20`,
				)
					.then((r) => active && setResults(r))
					.catch(() => active && setResults({ friends: [], exact: null }))
					.finally(() => active && setLoading(false));
			},
			q ? 250 : 0,
		);
		return () => {
			active = false;
			clearTimeout(timer);
		};
	}, [query]);

	const selected = new Set(value.map((user) => user.id));
	const options = [
		...(results?.friends ?? []).map((user) => ({ user, friend: true })),
		...(results?.exact ? [{ user: results.exact, friend: false }] : []),
	];
	const hasQuery = query.trim().length > 0;

	return (
		<div className="space-y-2">
			<div className="relative">
				<Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
				<Input
					className="pl-8"
					placeholder="Filter friends or enter an exact @username"
					aria-label="Find players to invite"
					autoCapitalize="none"
					autoCorrect="off"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
				{loading && (
					<Loader2 className="absolute right-2 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
				)}
			</div>
			{!loading && (
				<ul
					className="max-h-44 overflow-y-auto rounded-md border border-border"
					aria-label="Players you can invite"
				>
					{options.length === 0 && (
						<li className="p-2 text-sm text-muted-foreground">
							{hasQuery
								? "No friend matches, and no player has that exact username."
								: "No friends yet. Type someone's exact @username to invite them."}
						</li>
					)}
					{options.map(({ user, friend }) => (
						<li key={user.id}>
							<button
								type="button"
								className="flex w-full items-center gap-2 p-2 text-left text-sm hover:bg-muted disabled:opacity-50"
								disabled={selected.has(user.id) || value.length >= max}
								onClick={() => {
									onChange([...value, user]);
									setQuery("");
								}}
							>
								<RacerAvatar racer={user} className="h-6 w-6" />
								<span className="min-w-0 flex-1 truncate">
									{user.displayName}{" "}
									<span className="text-muted-foreground">
										@{user.username}
									</span>
								</span>
								<span className="text-xs text-muted-foreground">
									{selected.has(user.id)
										? "invited"
										: friend
											? "friend"
											: "exact match"}
								</span>
							</button>
						</li>
					))}
				</ul>
			)}
			{value.length > 0 && (
				<div className="flex flex-wrap gap-2">
					{value.map((user) => (
						<Badge key={user.id} variant="secondary" className="gap-1">
							@{user.username || user.displayName}
							<button
								type="button"
								aria-label={`Remove ${user.displayName}`}
								onClick={() => onChange(value.filter((u) => u.id !== user.id))}
							>
								<X className="h-3 w-3" />
							</button>
						</Badge>
					))}
				</div>
			)}
		</div>
	);
}
