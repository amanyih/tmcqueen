"use client";

import { MailWarning } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { authClient } from "@/lib/auth-client";

export function VerifyEmailBanner() {
	const { data: session } = authClient.useSession();
	const pathname = usePathname();
	const [sending, setSending] = useState(false);
	// The session is only known in the browser; avoid a hydration mismatch.
	const mounted = useMounted();

	if (
		!mounted ||
		!session?.user ||
		session.user.emailVerified ||
		(session.user as { isAnonymous?: boolean | null }).isAnonymous
	)
		return null;

	const resend = async () => {
		setSending(true);
		const { error } = await authClient.sendVerificationEmail({
			email: session.user.email,
			callbackURL: pathname,
		});
		setSending(false);
		if (error) {
			toast.error("Could not send verification email", {
				description: error.message,
			});
		} else {
			toast.success("Verification email sent", {
				description: `Check ${session.user.email}.`,
			});
		}
	};

	return (
		<div className="border-b border-border bg-muted/50">
			<div className="container mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-sm">
				<MailWarning className="h-4 w-4 text-primary" />
				<span>
					Verify your email ({session.user.email}) to appear on the leaderboard.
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
			</div>
		</div>
	);
}
