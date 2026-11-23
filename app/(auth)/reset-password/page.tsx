"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthFrame } from "@/features/auth/components/auth-frame";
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
		<AuthFrame
			title="Reset password"
			description={<>Choose a new password for your account.</>}
		>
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
		</AuthFrame>
	);
}

export default function ResetPasswordPage() {
	return (
		<div className="flex w-full justify-center">
			<Suspense fallback={null}>
				<ResetPasswordForm />
			</Suspense>
		</div>
	);
}
