"use client";

import { Flag, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { get, post } from "@/lib/api-client";
import { ensureRacer } from "@/lib/guest";
import type { RaceListItem, RaceState } from "../types";

/**
 * Creates a lobby (from a template) and takes you there; `invite` opens it
 * on the invite panel.
 */
export function useCreateRace() {
	const router = useRouter();
	const [creating, setCreating] = useState<string | null>(null);
	const create = async (
		template = "classic",
		{ invite = false }: { invite?: boolean } = {},
	) => {
		setCreating(invite ? "invite" : template);
		try {
			// No account needed: a guest identity is made on the spot.
			await ensureRacer();
			const race = await post<object, RaceState>("/race", { template });
			router.push(`/typing/race/${race.id}${invite ? "?invite=1" : ""}`);
		} catch (error) {
			setCreating(null);
			toast.error("Could not create a race", {
				description: error instanceof Error ? error.message : undefined,
			});
		}
	};
	/** Join the fullest open public lobby, or start one if there is none. */
	const quick = async () => {
		setCreating("quick");
		try {
			await ensureRacer();
			const open = await get<RaceListItem[]>(
				"/race?status=open&page=0&limit=30",
			);
			const best = open
				.filter((r) => r.isPublic && r.status === "WAITING")
				.sort((a, b) => b.participantCount - a.participantCount)[0];
			if (best) router.push(`/typing/race/${best.id}?join=1`);
			else await create("classic");
		} catch {
			await create("classic");
		}
	};
	return { create, quick, creating };
}

/** One click: a Classic lobby with a generated name; tune it in the lobby. */
export function NewRaceButton({
	children = "New race",
	template = "classic",
	...props
}: ButtonProps & { template?: string }) {
	const { create, creating } = useCreateRace();
	return (
		<Button onClick={() => create(template)} disabled={!!creating} {...props}>
			{creating ? (
				<Loader2 className="mr-2 h-4 w-4 animate-spin" />
			) : (
				<Flag className="mr-2 h-4 w-4" />
			)}
			{children}
		</Button>
	);
}
