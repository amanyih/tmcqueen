"use client";

import { Flag, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { post } from "@/lib/api-client";
import { ensureRacer } from "@/lib/guest";
import type { RaceState } from "../types";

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
	/**
	 * Matchmaking on the server: the fullest open quick lobby, or a new one.
	 * It starts by itself within seconds; ghosts fill empty seats.
	 */
	const quick = async () => {
		setCreating("quick");
		try {
			await ensureRacer();
			const race = await post<object, RaceState>("/race/quick", {});
			router.push(`/typing/race/${race.id}`);
		} catch (error) {
			setCreating(null);
			toast.error("Could not find a race", {
				description: error instanceof Error ? error.message : undefined,
			});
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
