"use client";

import { KeyRound, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { FormMessage, type FormMessageState } from "./form-message";

/**
 * The second sign-in step for accounts with two-factor on: a code from the
 * authenticator app, or one of the backup codes.
 */
export function TwoFactorStep({
	onDone,
	onCancel,
}: {
	onDone: () => void;
	onCancel: () => void;
}) {
	const [backup, setBackup] = useState(false);
	const [code, setCode] = useState("");
	const [trust, setTrust] = useState(false);
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState<FormMessageState | null>(null);

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setMessage(null);
		const clean = backup ? code.trim() : code.replace(/\s/g, "");
		const { error } = backup
			? await authClient.twoFactor.verifyBackupCode({
					code: clean,
					trustDevice: trust,
				})
			: await authClient.twoFactor.verifyTotp({
					code: clean,
					trustDevice: trust,
				});
		if (error) {
			setLoading(false);
			setMessage({
				kind: "error",
				text: backup
					? "That backup code didn't work. Each one works once."
					: "That code didn't work. Check the time on your phone and try the newest code.",
			});
			return;
		}
		onDone();
	};

	return (
		<form onSubmit={submit} className="grid gap-4">
			<div className="flex items-start gap-3 rounded-xl border bg-surface p-3 text-sm">
				<ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
				<p className="text-muted-foreground">
					{backup
						? "Enter one of the backup codes you saved when you turned on two-factor."
						: "Open your authenticator app and enter the 6-digit code for Keys."}
				</p>
			</div>
			<div className="grid gap-2">
				<Label htmlFor="two-factor-code">
					{backup ? "Backup code" : "Authentication code"}
				</Label>
				<Input
					id="two-factor-code"
					autoFocus
					required
					value={code}
					onChange={(e) => setCode(e.target.value)}
					{...(backup
						? { autoComplete: "off", placeholder: "xxxxx-xxxxx" }
						: {
								inputMode: "numeric" as const,
								autoComplete: "one-time-code",
								pattern: "[0-9 ]{6,7}",
								maxLength: 7,
								placeholder: "123 456",
								className: "font-mono text-lg tracking-[0.3em]",
							})}
				/>
			</div>
			<div className="flex items-center gap-2">
				<Checkbox
					id="trust-device"
					checked={trust}
					onCheckedChange={(v) => setTrust(v === true)}
				/>
				<Label htmlFor="trust-device" className="font-normal">
					Trust this device for 30 days
				</Label>
			</div>
			<FormMessage message={message} />
			<Button type="submit" size="lg" className="w-full" disabled={loading}>
				{loading ? "Checking..." : "Verify"}
			</Button>
			<div className="flex items-center justify-between text-[13px] text-muted-foreground">
				<button
					type="button"
					onClick={() => {
						setBackup((b) => !b);
						setCode("");
						setMessage(null);
					}}
					className="inline-flex items-center gap-1.5 underline-offset-4 hover:text-foreground hover:underline"
				>
					<KeyRound className="h-3.5 w-3.5" />
					{backup ? "Use the authenticator app" : "Use a backup code"}
				</button>
				<button
					type="button"
					onClick={onCancel}
					className="underline-offset-4 hover:text-foreground hover:underline"
				>
					Back
				</button>
			</div>
		</form>
	);
}
