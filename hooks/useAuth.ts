import { authClient } from "@/lib/auth-client";
import type { User } from "@/types";

export const useAuth = () => {
	const { data: session, isPending, error } = authClient.useSession();

	const user = session?.user
		? ({
				...session.user,
				// Map better-auth fields to existing User type fields
				displayName: session.user.name,
				avatar: session.user.image,
				verified: session.user.emailVerified,
				// Relations/Extra fields would need separate fetching or session extension
				badges: [],
				isPremium: false,
			} as unknown as User)
		: undefined;

	return {
		user,
		loading: isPending,
		error,
	};
};
