"use client";

import { useTheme } from "next-themes";
import { useEffect, useEffectEvent, useState } from "react";
import { usePendingResultSync } from "@/features/practice/hooks/use-pending-result-sync";
import { clearApiToken, get } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { useAuthStore } from "@/store";
import type { User } from "@/types";

/**
 * Mirrors the Better Auth session into the auth store, enriched with the
 * hudson profile (`/user/me`). Falls back to session fields if hudson is
 * unreachable so the UI still knows the user is signed in.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
	const { data: session, isPending } = authClient.useSession();
	const login = useAuthStore((state) => state.login);
	const logout = useAuthStore((state) => state.logout);
	const setLoading = useAuthStore((state) => state.setLoading);
	const setGuest = useAuthStore((state) => state.setGuest);
	const sessionUser = session?.user;
	const { setTheme } = useTheme();
	// An event, not a dependency: setTheme changes with every theme change,
	// and re-running the sign-in effect then would put the saved theme back
	// over the one just picked.
	const applySavedTheme = useEffectEvent((theme: string) => setTheme(theme));
	// Set only when Hudson returned the profile, i.e. saving will work.
	const [hudsonUserId, setHudsonUserId] = useState<string | null>(null);
	usePendingResultSync(hudsonUserId);

	useEffect(() => {
		if (isPending) {
			setLoading(true);
			return;
		}

		if (!sessionUser) {
			clearApiToken();
			setHudsonUserId(null);
			logout();
			setLoading(false);
			return;
		}

		let cancelled = false;
		// A guest racing from a link: keep the visitor signed out elsewhere.
		if ((sessionUser as { isAnonymous?: boolean | null }).isAnonymous) {
			setHudsonUserId(null);
			get<User>("/user/me")
				.then((user) => !cancelled && setGuest(user))
				.catch(() => !cancelled && setGuest(null))
				.finally(() => !cancelled && setLoading(false));
			return () => {
				cancelled = true;
			};
		}
		get<User>("/user/me")
			.then((user) => {
				if (!cancelled) setHudsonUserId(user.id);
				return user;
			})
			.catch(
				() =>
					({
						id: sessionUser.id,
						email: sessionUser.email,
						displayName: sessionUser.name,
						avatar: sessionUser.image || undefined,
						verified: sessionUser.emailVerified,
						badges: [],
						isPremium: false,
					}) as unknown as User,
			)
			.then((user) => {
				if (cancelled) return;
				login(user);
				setLoading(false);
				// The account's saved theme wins on sign-in.
				const saved = user.Config?.theme;
				if (saved) applySavedTheme(saved.toLowerCase());
			});

		return () => {
			cancelled = true;
		};
	}, [sessionUser, isPending, login, logout, setLoading, setGuest]);

	return <>{children}</>;
}
