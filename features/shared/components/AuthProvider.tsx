"use client";

import { useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import { useAuthStore } from "@/store";
import type { User } from "@/types";

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const { data: session, isPending, error } = authClient.useSession();
	const { login, logout, setLoading } = useAuthStore();

	useEffect(() => {
		setLoading(isPending);

		if (session?.user) {
			const mappedUser: User = {
				...session.user,
				// Map better-auth fields to existing User type fields
				displayName: session.user.name,
				avatar: session.user.image || undefined,
				verified: session.user.emailVerified,
				// Relations/Extra fields would need separate fetching or session extension
				badges: [],
				isPremium: false,
			} as unknown as User;

			login(mappedUser);
		} else if (!isPending && !session) {
			logout();
		}
	}, [session, isPending, login, logout, setLoading]);

	return <>{children}</>;
}
