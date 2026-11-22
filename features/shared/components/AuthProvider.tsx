"use client";

import { useEffect } from "react";
import { clearApiToken, get } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { useAuthStore } from "@/store";
import type { User } from "@/types";

export function AuthProvider({ children }: { children: React.ReactNode }) {
	const { data: session, isPending } = authClient.useSession();
	const { login, logout, setLoading } = useAuthStore();

	useEffect(() => {
		setLoading(isPending);

		if (session?.user) {
			void get<User>("/user/me")
				.then(login)
				.catch(() => {
					login({
						...session.user,
						displayName: session.user.name,
						avatar: session.user.image || undefined,
						verified: session.user.emailVerified,
						badges: [],
						isPremium: false,
					} as unknown as User);
				});
		} else if (!isPending && !session) {
			clearApiToken();
			logout();
		}
	}, [session, isPending, login, logout, setLoading]);

	return <>{children}</>;
}
