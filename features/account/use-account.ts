"use client";

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";

type Me = {
	id: string;
	verified: boolean;
	tourDoneAt: string | null;
	UserData?: { completedTests: number } | null;
};

/**
 * Where a signed-in account stands for onboarding: email verified (from
 * the live session), tests taken and walkthrough done (from the account,
 * so it's the same on every device). `ready` once both are known.
 */
export function useAccount() {
	const { data: session, isPending } = authClient.useSession();
	const sessionUser = session?.user as
		| { email: string; emailVerified: boolean; isAnonymous?: boolean | null }
		| undefined;
	const signedIn = !!sessionUser && !sessionUser.isAnonymous;
	const me = useQuery({
		queryKey: ["me"],
		queryFn: () => get<Me>("/user/me"),
		enabled: signedIn,
	});
	return {
		signedIn,
		ready: !isPending && (!signedIn || !!me.data),
		email: sessionUser?.email ?? null,
		verified: !!sessionUser?.emailVerified,
		tests: me.data?.UserData?.completedTests ?? null,
		tourDone: me.data ? !!me.data.tourDoneAt : null,
	};
}
