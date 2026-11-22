import { toast } from "sonner";
import { post } from "@/lib/api-client";

export type SubmitStatus = "saved" | "failed";

/** Saves a practice result and announces any badges it unlocked. */
export function submitResult(
	payload: Record<string, unknown>,
	{ quiet = false }: { quiet?: boolean } = {},
): Promise<SubmitStatus> {
	return post("/result", payload).then(
		(saved) => {
			for (const badge of (
				saved as { newBadges?: { name: string; xp: number }[] }
			).newBadges ?? []) {
				toast.success(`Badge unlocked: ${badge.name}`, {
					description: `+${badge.xp} XP`,
				});
			}
			return "saved" as const;
		},
		() => {
			if (!quiet)
				toast.error("Could not save your result", {
					description: "Check your connection and try again.",
				});
			return "failed" as const;
		},
	);
}
