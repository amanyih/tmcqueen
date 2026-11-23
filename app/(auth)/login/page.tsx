import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/components/login-form";
import { safeCallbackURL } from "@/features/auth/lib/callback-url";
import { auth, enabledSocialProviders } from "@/lib/auth";

export default async function Page({
	searchParams,
}: {
	searchParams: Promise<{ callbackURL?: string }>;
}) {
	const callbackURL = safeCallbackURL((await searchParams).callbackURL);
	const session = await auth.api.getSession({ headers: await headers() });

	// Guests (anonymous sessions) may sign up or sign in; their races move over.
	if (session && !session.user.isAnonymous) {
		redirect(callbackURL);
	}

	return (
		<div className="flex w-full justify-center">
			<LoginForm
				callbackURL={callbackURL}
				socialProviders={enabledSocialProviders}
			/>
		</div>
	);
}
