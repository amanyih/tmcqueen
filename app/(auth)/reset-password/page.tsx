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

function ResetPasswordForm() {
	const searchParams = useSearchParams();
	const token = searchParams.get("token");
	const [password, setPassword] = useState("");
	const [message, setMessage] = useState<string | null>(
		token ? null : "This reset link is missing a token.",
	);
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();

		if (!token) {
			return;
		}

		setLoading(true);
		const response = await fetch("/api/auth/reset-password", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				token,
				newPassword: password,
			}),
		});

		setLoading(false);
		setMessage(
			response.ok
				? "Your password has been updated."
				: "This reset link is invalid or expired.",
		);
	};

	return (
		<Card className="mx-auto max-w-sm">
			<CardHeader>
				<CardTitle>Reset password</CardTitle>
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
							disabled={!token || loading}
						/>
					</div>
					{message && (
						<p className="text-sm text-muted-foreground">{message}</p>
					)}
					<Button type="submit" disabled={!token || loading}>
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
		<Suspense fallback={<div>Loading...</div>}>
			<ResetPasswordForm />
		</Suspense>
	);
}
