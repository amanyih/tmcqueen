"use client";

import { useQuery } from "@tanstack/react-query";
import { Flag, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { get, post } from "@/lib/api-client";
import type { RaceState } from "../types";

const LENGTHS = [25, 50, 100];

/**
 * One click: creates a lobby from your defaults with a generated name and
 * takes you there. Everything can be changed in the lobby.
 */
export function NewRaceButton({
	children = "New race",
	...props
}: ButtonProps) {
	const router = useRouter();
	const [creating, setCreating] = useState(false);
	const config = useQuery({
		queryKey: ["configuration"],
		queryFn: () => get<{ words: number }>("/configuration/me"),
		staleTime: 60_000,
	});

	const create = async () => {
		setCreating(true);
		try {
			const words = config.data?.words;
			const race = await post<object, RaceState>("/race", {
				subMode: words && LENGTHS.includes(words) ? words : 25,
			});
			router.push(`/typing/race/${race.id}`);
		} catch (error) {
			setCreating(false);
			toast.error("Could not create a race", {
				description: error instanceof Error ? error.message : undefined,
			});
		}
	};

	return (
		<Button onClick={create} disabled={creating} {...props}>
			{creating ? (
				<Loader2 className="mr-2 h-4 w-4 animate-spin" />
			) : (
				<Flag className="mr-2 h-4 w-4" />
			)}
			{children}
		</Button>
	);
}
