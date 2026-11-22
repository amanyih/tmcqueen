"use client";

import { useTheme } from "next-themes";
import { useEffect } from "react";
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
	const sessionUser = session?.user;
	const { setTheme } = useTheme();

	useEffect(() => {
		if (isPending) {
			setLoading(true);
			return;
		}

		if (!sessionUser) {
			clearApiToken();
			logout();
			setLoading(false);
			return;
		}

		let cancelled = false;
		get<User>("/user/me")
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
				if (saved) setTheme(saved.toLowerCase());
			});

		return () => {
			cancelled = true;
		};
	}, [sessionUser, isPending, login, logout, setLoading, setTheme]);

	return <>{children}</>;
}
