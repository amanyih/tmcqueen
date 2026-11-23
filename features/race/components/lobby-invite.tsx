"use client";

import { Copy, Send, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { post } from "@/lib/api-client";
import type { RaceProfile, RaceState } from "../types";
import { Invite } from "./invite";
import { RaceShareDialog } from "./race-share";

/** Invite friends (or an exact @username) and share the link. */
export function LobbyInvite({ race }: { race: RaceState }) {
	const [picked, setPicked] = useState<RaceProfile[]>([]);
	const [sending, setSending] = useState(false);
	const [sharing, setSharing] = useState(false);
	const already = new Set([
		...race.invitedUsers,
		...race.participants.map((p) => p.id),
	]);

	const send = async () => {
		setSending(true);
		try {
			await post(`/race/${race.id}/invite`, {
				userIds: picked.map((p) => p.id),
			});
			toast.success(
				picked.length === 1
					? `Invited @${picked[0].username}`
					: `Invited ${picked.length} players`,
			);
			setPicked([]);
		} catch (error) {
			toast.error("Could not send invites", {
				description: error instanceof Error ? error.message : undefined,
			});
		} finally {
			setSending(false);
		}
	};

	return (
		<section
			id="race-invite"
			className="scroll-mt-24 space-y-4 rounded-2xl border bg-card p-5"
			aria-label="Invite"
		>
			<div className="flex flex-wrap items-baseline justify-between gap-x-2">
				<h2 className="text-sm font-semibold">Invite friends</h2>
				<div className="-mr-2 flex">
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							void navigator.clipboard
								.writeText(window.location.href)
								.then(() =>
									toast.success("Race link copied", {
										description:
											"Anyone with the link can join, no account needed.",
									}),
								);
						}}
					>
						<Copy className="mr-1.5 h-3.5 w-3.5" /> Copy invite link
					</Button>
					<Button variant="ghost" size="sm" onClick={() => setSharing(true)}>
						<Share2 className="mr-1.5 h-3.5 w-3.5" /> Share invite
					</Button>
				</div>
			</div>
			<RaceShareDialog race={race} open={sharing} onOpenChange={setSharing} />
			<Invite
				value={picked}
				onChange={(users) => setPicked(users.filter((u) => !already.has(u.id)))}
			/>
			{picked.length > 0 && (
				<Button onClick={send} disabled={sending} className="w-full">
					<Send className="mr-2 h-4 w-4" />
					Send {picked.length === 1 ? "invite" : `${picked.length} invites`}
				</Button>
			)}
		</section>
	);
}
