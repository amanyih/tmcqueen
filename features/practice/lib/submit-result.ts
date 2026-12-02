import { toast } from "sonner";
import { post } from "@/lib/api-client";
import { ApiError } from "@/types/api-error";

export type SubmitStatus = "saved" | "failed" | "rejected";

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
		(error: unknown) => {
			const code = error instanceof ApiError ? error.statusCode : 0;
			// The server checks that a result's numbers add up; one that
			// doesn't will never save, so don't offer to retry it.
			if (code === 400) {
				if (!quiet)
					toast.error("This result wasn't saved", {
						description:
							"Its numbers didn't add up, so it can't count. Try another test.",
					});
				return { status: "rejected" as const };
			}
			if (!quiet)
				toast.error("Could not save your result", {
					description:
						code === 429
							? "You're saving results very quickly. Wait a moment and try again."
							: "Check your connection and try again.",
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
