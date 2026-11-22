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

/** Search players by display name and pick who to invite. */
export function Invite({ value, onChange, max = 20 }: Props) {
	const [query, setQuery] = useState("");
	const [results, setResults] = useState<RaceProfile[]>([]);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		const q = query.trim();
		if (!q) {
			setResults([]);
			return;
		}
		setLoading(true);
		const timer = setTimeout(() => {
			get<RaceProfile[]>(`/user/search?q=${encodeURIComponent(q)}&limit=8`)
				.then(setResults)
				.catch(() => setResults([]))
				.finally(() => setLoading(false));
		}, 250);
		return () => clearTimeout(timer);
	}, [query]);

	const selected = new Set(value.map((user) => user.id));

	return (
		<div className="space-y-2">
			<div className="relative">
				<Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
				<Input
					className="pl-8"
					placeholder="Search players by name"
					aria-label="Search players to invite"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
				/>
				{loading && (
					<Loader2 className="absolute right-2 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
				)}
			</div>
			{query.trim() && !loading && (
				<ul className="max-h-40 overflow-y-auto rounded-md border border-border">
					{results.length === 0 && (
						<li className="p-2 text-sm text-muted-foreground">
							No players found.
						</li>
					)}
					{results.map((user) => (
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
								{user.displayName}
								{selected.has(user.id) && (
									<span className="ml-auto text-xs text-muted-foreground">
										invited
									</span>
								)}
							</button>
						</li>
					))}
				</ul>
			)}
			{value.length > 0 && (
				<div className="flex flex-wrap gap-2">
					{value.map((user) => (
						<Badge key={user.id} variant="secondary" className="gap-1">
							{user.displayName}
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
