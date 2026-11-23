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

	if (session) {
		redirect(callbackURL);
	}

	return (
		<div className="flex min-h-screen w-full items-center justify-center px-4">
			<LoginForm
				callbackURL={callbackURL}
				socialProviders={enabledSocialProviders}
			/>
		</div>
	);
}
