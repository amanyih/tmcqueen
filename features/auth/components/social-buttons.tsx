"use client";

import { GitHubLogoIcon } from "@radix-ui/react-icons";
import { Button } from "@/components/ui/button";
import { afterSignup } from "@/features/auth/lib/callback-url";
import type { SocialProvider } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";

const LABELS: Record<SocialProvider, string> = {
	google: "Google",
	github: "GitHub",
};

type Props = {
	providers: SocialProvider[];
	callbackURL: string;
	disabled?: boolean;
	onStart: () => void;
	onError: (message: string) => void;
};

export function SocialButtons({
	providers,
	callbackURL,
	disabled,
	onStart,
	onError,
}: Props) {
	if (providers.length === 0) return null;

	const signIn = async (provider: SocialProvider) => {
		onStart();
		await authClient.signIn.social(
			// A Google/GitHub sign-up is new too: same welcome as email.
			{ provider, callbackURL, newUserCallbackURL: afterSignup(callbackURL) },
			{ onError: (ctx) => onError(ctx.error.message) },
		);
	};

	return (
		<>
			<div className="relative text-center text-xs uppercase text-muted-foreground">
				<span className="relative z-10 bg-background px-2">
					or continue with
				</span>
				<div className="absolute inset-x-0 top-1/2 border-t border-border" />
			</div>
			<div
				className={
					providers.length > 1 ? "grid grid-cols-2 gap-4" : "grid gap-4"
				}
			>
				{providers.map((provider) => (
					<Button
						key={provider}
						variant="outline"
						size="lg"
						className="w-full"
						disabled={disabled}
						type="button"
						onClick={() => signIn(provider)}
					>
						{provider === "github" && <GitHubLogoIcon className="mr-2" />}
						{LABELS[provider]}
					</Button>
				))}
			</div>
		</>
	);
}
