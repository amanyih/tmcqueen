import { toast } from "sonner";
import { post } from "@/lib/api-client";

export type SubmitStatus = "saved" | "failed";

/** Saves a practice result (with its id) and announces new badges. */
export function saveResult(
	payload: Record<string, unknown>,
	{ quiet = false }: { quiet?: boolean } = {},
): Promise<{ status: SubmitStatus; id?: string }> {
	return post<Record<string, unknown>, { id: string }>("/result", payload).then(
		(saved) => {
			for (const badge of (
				saved as { newBadges?: { name: string; xp: number }[] }
			).newBadges ?? []) {
				toast.success(`Badge unlocked: ${badge.name}`, {
					description: `+${badge.xp} XP`,
				});
			}
			return { status: "saved" as const, id: saved.id };
		},
		() => {
			if (!quiet)
				toast.error("Could not save your result", {
					description: "Check your connection and try again.",
				});
			return { status: "failed" as const };
		},
	);
}

/** Saves a practice result and announces any badges it unlocked. */
export function submitResult(
	payload: Record<string, unknown>,
	options: { quiet?: boolean } = {},
): Promise<SubmitStatus> {
	return saveResult(payload, options).then((r) => r.status);
}
