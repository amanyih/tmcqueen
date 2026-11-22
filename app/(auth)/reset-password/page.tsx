"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	FormMessage,
	type FormMessageState,
} from "@/features/auth/components/form-message";
import { authClient } from "@/lib/auth-client";

function ResetPasswordForm() {
	const searchParams = useSearchParams();
	const token = searchParams.get("token");
	const linkError = searchParams.get("error");
	const [password, setPassword] = useState("");
	const [done, setDone] = useState(false);
	const [message, setMessage] = useState<FormMessageState | null>(
		token && !linkError
			? null
			: { kind: "error", text: "This reset link is invalid or expired." },
	);
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();

		if (!token) {
			return;
		}

		setLoading(true);
		const { error } = await authClient.resetPassword({
			token,
			newPassword: password,
		});

		setLoading(false);
		setDone(!error);
		setMessage(
			error
				? { kind: "error", text: "This reset link is invalid or expired." }
				: {
						kind: "success",
						text: "Your password has been updated. You can log in now.",
					},
		);
	};

	return (
		<Card className="mx-auto w-full max-w-sm border-border/80 bg-card/90 shadow-xl shadow-black/[0.03] backdrop-blur">
			<CardHeader>
				<CardTitle className="text-xl">Reset password</CardTitle>
				<CardDescription>
					Choose a new password for your account.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSubmit} className="grid gap-4">
					<div className="grid gap-2">
						<Label htmlFor="password">New password</Label>
						<Input
							id="password"
							type="password"
							required
							minLength={8}
							value={password}
							onChange={(event) => setPassword(event.target.value)}
							disabled={!token || loading || done}
						/>
					</div>
					<FormMessage message={message} />
					<Button type="submit" disabled={!token || loading || done}>
						{loading ? "Updating..." : "Update password"}
					</Button>
					<Link href="/login" className="text-center text-sm underline">
						Back to login
					</Link>
				</form>
			</CardContent>
		</Card>
	);
}

export default function ResetPasswordPage() {
	return (
		<div className="flex min-h-screen w-full items-center justify-center px-4">
			<Suspense fallback={null}>
				<ResetPasswordForm />
			</Suspense>
		</div>
	);
}
