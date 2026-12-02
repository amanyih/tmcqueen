"use client";

import { ArrowRight, Gauge, MailWarning } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/features/account/use-account";
import { useResendVerification } from "@/features/account/verify";
import { useMounted } from "@/hooks/use-mounted";

function Strip({ children }: { children: React.ReactNode }) {
	return (
		<div className="border-b border-border bg-muted/50">
			<div className="container mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-sm">
				{children}
			</div>
		</div>
	);
}

/**
 * One account prompt under the navbar, most useful first: take the
 * baseline test (until the account has a result), then verify the email.
 */
export function VerifyEmailBanner() {
	const pathname = usePathname();
	const mounted = useMounted();
	const { signedIn, ready, verified, tests } = useAccount();
	const { resend, sending, email } = useResendVerification();
	if (!mounted || !signedIn || !ready) return null;

	if (tests === 0) {
		const onPractice = pathname === "/typing/practice";
		return (
			<Strip>
				<Gauge className="h-4 w-4 text-primary" />
				<span>
					<span className="font-medium">Take your baseline.</span>{" "}
					<span className="text-muted-foreground">
						{onPractice
							? "Your first 30-second test sets it: just start typing."
							: "A 30-second test that finds your speed and the keys slowing you down."}
					</span>
				</span>
				{!onPractice && (
					<Link
						href="/typing/practice?welcome=1"
						className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
					>
						Start <ArrowRight className="h-3.5 w-3.5" />
					</Link>
				)}
			</Strip>
		);
	}

	if (verified) return null;
	return (
		<Strip>
			<MailWarning className="h-4 w-4 text-primary" />
			<span>
				Verify {email} to rank on leaderboards and earn the{" "}
				<span className="font-medium">Verified</span> badge (+100 XP).
			</span>
			<Button
				variant="link"
				size="sm"
				className="h-auto p-0"
				onClick={resend}
				disabled={sending}
			>
				{sending ? "Sending..." : "Resend link"}
			</Button>
		</Strip>
	);
}
