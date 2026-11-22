import Link from "next/link";
import type { ReactNode } from "react";
import { UserAvatar } from "@/features/shared/components/user-avatar";
import type { Player } from "../api";

/** Avatar, name and @handle linking to the player's profile. */
export function PlayerRow({
	player,
	children,
}: {
	player: Player;
	children?: ReactNode;
}) {
	return (
		<li className="flex items-center gap-3 py-2">
			<Link
				href={`/u/${player.username}`}
				className="flex min-w-0 flex-1 items-center gap-3 rounded-md hover:opacity-80"
			>
				<UserAvatar name={player.displayName} avatar={player.avatar} />
				<span className="min-w-0">
					<span className="block truncate text-sm font-medium">
						{player.displayName}
					</span>
					<span className="block truncate text-xs text-muted-foreground">
						@{player.username}
					</span>
				</span>
			</Link>
			{children}
		</li>
	);
}
