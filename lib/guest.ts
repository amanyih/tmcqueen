import { clearApiToken, get } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { useAuthStore } from "@/store";
import type { User } from "@/types";

function authSettled() {
	return new Promise<void>((resolve) => {
		if (!useAuthStore.getState().isLoading) return resolve();
		const stop = useAuthStore.subscribe((s) => {
			if (!s.isLoading) {
				stop();
				resolve();
			}
		});
	});
}

let pending: Promise<string> | null = null;

/**
 * The id to race as: the signed-in user, an existing guest, or a new guest
 * (anonymous session) created on the spot. No account is ever required.
 */
export async function ensureRacer(): Promise<string> {
	await authSettled();
	const { user, guest } = useAuthStore.getState();
	if (user) return user.id;
	if (guest) return guest.id;
	pending ??= (async () => {
		try {
			const res = await authClient.signIn.anonymous();
			if (res.error) throw new Error(res.error.message ?? "Sign-in failed");
			clearApiToken();
			const me = await get<User>("/user/me");
			useAuthStore.getState().setGuest(me);
			return me.id;
		} finally {
			pending = null;
		}
	})();
	return pending;
}

/** Your id in races: account or guest. */
export const useRacerId = () => useAuthStore((s) => s.user?.id ?? s.guest?.id);
