"use client";

import { Bug, Lightbulb, Loader2, MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { create } from "zustand";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAccount } from "@/features/account/use-account";
import { post } from "@/lib/api-client";
import { errorReporter } from "@/lib/telemetry/client";
import { cn } from "@/lib/utils";

export type FeedbackKind = "bug" | "idea" | "other";

/** Open the feedback dialog from anywhere (footer, menus, error pages). */
export const useFeedback = create<{
	open: boolean;
	kind: FeedbackKind;
	show: (kind?: FeedbackKind) => void;
	hide: () => void;
}>((set) => ({
	open: false,
	kind: "bug",
	show: (kind = "bug") => set({ open: true, kind }),
	hide: () => set({ open: false }),
}));

const KINDS: {
	id: FeedbackKind;
	label: string;
	icon: typeof Bug;
	placeholder: string;
}[] = [
	{
		id: "bug",
		label: "Bug",
		icon: Bug,
		placeholder:
			"What happened, and what did you expect? Steps to make it happen again help a lot.",
	},
	{
		id: "idea",
		label: "Idea",
		icon: Lightbulb,
		placeholder: "What would you like Keys to do? What would it help you with?",
	},
	{
		id: "other",
		label: "Other",
		icon: MessageCircle,
		placeholder: "Anything else on your mind.",
	},
];

/** "Report a bug / suggest a feature": goes straight to the team's inbox. */
export function FeedbackDialog() {
	const { open, kind: initialKind, hide } = useFeedback();
	const pathname = usePathname();
	const { signedIn } = useAccount();
	const [kind, setKind] = useState<FeedbackKind>(initialKind);
	const [message, setMessage] = useState("");
	const [email, setEmail] = useState("");
	const [sending, setSending] = useState(false);
	useEffect(() => {
		if (open) setKind(initialKind);
	}, [open, initialKind]);
	const meta = KINDS.find((k) => k.id === kind) ?? KINDS[0];
	// The last error's reference (if recent) goes with a bug report.
	const reference =
		open && kind === "bug" ? errorReporter.recentReference() : undefined;

	const send = async (e: React.FormEvent) => {
		e.preventDefault();
		setSending(true);
		try {
			await post("/feedback", {
				kind,
				message: reference
					? `${message.trim()}\n\nError reference: ${reference}`
					: message.trim(),
				page: pathname,
				...(!signedIn && email.trim() ? { email: email.trim() } : {}),
			});
			toast.success("Thanks, we got it", {
				description:
					kind === "bug" ? "We'll look into it." : "Every idea gets read.",
			});
			setMessage("");
			hide();
		} catch (error) {
			toast.error("Couldn't send it", {
				description: error instanceof Error ? error.message : undefined,
			});
		} finally {
			setSending(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={(next) => !next && hide()}>
			<DialogContent className="sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Report a bug or share an idea</DialogTitle>
					<DialogDescription>
						It goes straight to the people building Keys. We attach the page
						you&apos;re on
						{reference ? (
							<>
								{" "}
								and the error&apos;s reference,{" "}
								<span className="font-mono">{reference}</span>
							</>
						) : null}
						.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={send} className="space-y-3">
					<fieldset className="grid grid-cols-3 gap-2">
						<legend className="sr-only">What is it?</legend>
						{KINDS.map(({ id, label, icon: Icon }) => (
							<button
								key={id}
								type="button"
								aria-pressed={kind === id}
								onClick={() => setKind(id)}
								className={cn(
									"flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors",
									kind === id
										? "border-primary bg-primary/10 font-medium text-foreground"
										: "text-muted-foreground hover:bg-accent",
								)}
							>
								<Icon className="h-4 w-4" />
								{label}
							</button>
						))}
					</fieldset>
					<textarea
						aria-label="Your message"
						value={message}
						onChange={(e) => setMessage(e.target.value)}
						placeholder={meta.placeholder}
						rows={6}
						maxLength={4000}
						required
						minLength={5}
						className="w-full resize-y rounded-lg border bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					/>
					{!signedIn && (
						<Input
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="Your email, if you'd like a reply (optional)"
							aria-label="Your email (optional)"
						/>
					)}
					<p className="text-xs text-muted-foreground">
						Page: <span className="font-mono">{pathname}</span>
					</p>
					<DialogFooter>
						<Button type="button" variant="outline" onClick={hide}>
							Cancel
						</Button>
						<Button
							type="submit"
							disabled={sending || message.trim().length < 5}
						>
							{sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
							Send
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

/** A plain text button that opens the dialog (footers, empty states). */
export function FeedbackLink({
	children = "Report a bug or idea",
	kind,
	className,
}: {
	children?: React.ReactNode;
	kind?: FeedbackKind;
	className?: string;
}) {
	const show = useFeedback((s) => s.show);
	return (
		<button type="button" onClick={() => show(kind)} className={className}>
			{children}
		</button>
	);
}
