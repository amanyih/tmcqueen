import { toast } from "sonner";
import { post } from "@/lib/api-client";
import { ApiError } from "@/types/api-error";

export type SubmitStatus = "saved" | "failed" | "rejected";

/**
 * Saves a practice result (with its id). Badges it unlocked arrive as
 * notifications, which the bell pops up once; `badges` says how many, so the
 * caller can fetch them now instead of waiting for the live ping.
 */
export function saveResult(
	payload: Record<string, unknown>,
	{ quiet = false }: { quiet?: boolean } = {},
): Promise<{ status: SubmitStatus; id?: string; badges?: number }> {
	return post<Record<string, unknown>, { id: string; newBadges?: unknown[] }>(
		"/result",
		payload,
	).then(
		(saved) => ({
			status: "saved" as const,
			id: saved.id,
			badges: saved.newBadges?.length ?? 0,
		}),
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

/** Saves a practice result; any badges it unlocked arrive as notifications. */
export function submitResult(
	payload: Record<string, unknown>,
	options: { quiet?: boolean } = {},
): Promise<SubmitStatus> {
	return saveResult(payload, options).then((r) => r.status);
}
