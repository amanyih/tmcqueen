"use client";

import {
	BadgeCheck,
	KeyRound,
	ListOrdered,
	MailWarning,
	Medal,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useAccount } from "./use-account";

/** What verifying gets you: shown wherever we ask for it. */
export const VERIFY_REASONS = [
	{ icon: ListOrdered, text: "Rank on the leaderboard and the daily board" },
	{ icon: Medal, text: "The Verified badge, worth 100 XP" },
	{ icon: BadgeCheck, text: "A verified check next to your name" },
	{ icon: KeyRound, text: "Get back in if you forget your password" },
];

/** Sends a fresh verification link to the signed-in email. */
export function useResendVerification() {
	const pathname = usePathname();
	const { email } = useAccount();
	const [sending, setSending] = useState(false);
	const resend = async () => {
		if (!email) return;
		setSending(true);
		const { error } = await authClient.sendVerificationEmail({
			email,
			callbackURL: pathname,
		});
		setSending(false);
		if (error) {
			toast.error("Could not send the link", { description: error.message });
		} else {
			toast.success("Verification link sent", {
				description: `Check ${email} (and your spam folder).`,
			});
		}
	};
	return { resend, sending, email };
}

export function ResendButton({
	className,
	variant = "default",
}: {
	className?: string;
	variant?: "default" | "outline" | "link";
}) {
	const { resend, sending } = useResendVerification();
	return (
		<Button
			size="sm"
			variant={variant}
			onClick={resend}
			disabled={sending}
			className={className}
		>
			{sending ? "Sending…" : "Send verification link"}
		</Button>
	);
}

/** The full pitch: why verify, and the button. */
export function VerifyCard({ className }: { className?: string }) {
	const { email } = useAccount();
	return (
		<section
			aria-label="Verify your email"
			className={cn(
				"rounded-2xl border border-primary/30 bg-primary/[0.04] p-4",
				className,
			)}
		>
			<p className="flex items-center gap-2 text-sm font-medium">
				<MailWarning className="h-4 w-4 text-primary" />
				Your email isn&apos;t verified
			</p>
			<p className="mt-1 text-xs text-muted-foreground">
				One click in the email we sent to {email}. Verifying gets you:
			</p>
			<ul className="mt-3 space-y-1.5">
				{VERIFY_REASONS.map(({ icon: Icon, text }) => (
					<li key={text} className="flex items-center gap-2 text-sm">
						<Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
						{text}
					</li>
				))}
			</ul>
			<ResendButton className="mt-4" />
		</section>
	);
}

/** Under a result: it saved, but isn't ranked until the email is verified. */
export function UnrankedResultNotice() {
	const { signedIn, verified, ready } = useAccount();
	if (!ready || !signedIn || verified) return null;
	return (
		<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/[0.04] px-4 py-3 text-sm">
			<p className="flex items-center gap-2">
				<MailWarning className="h-4 w-4 shrink-0 text-primary" />
				<span>
					<span className="font-medium">
						This result isn&apos;t ranked yet.
					</span>{" "}
					<span className="text-muted-foreground">
						Verify your email to put it on the leaderboard and earn the Verified
						badge (+100 XP).
					</span>
				</span>
			</p>
			<ResendButton variant="outline" />
		</div>
	);
}
