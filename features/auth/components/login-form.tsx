"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { authClient } from "@/lib/auth-client";

export function LoginForm() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const router = useRouter();

	const handleLogin = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		await authClient.signIn.email(
			{
				email,
				password,
			},
			{
				onSuccess: () => {
					router.push("/");
				},
				onError: (ctx) => {
					setError(ctx.error.message);
					setLoading(false);
				},
			},
		);
	};

	const handleSocialLogin = async (provider: "google" | "github") => {
		setLoading(true);
		setError(null);
		await authClient.signIn.social(
			{
				provider,
				callbackURL: "/",
			},
			{
				onSuccess: () => {
					// Redirect handled by callbackURL
				},
				onError: (ctx) => {
					setError(ctx.error.message);
					setLoading(false);
				},
			},
		);
	};

	const handlePasswordReset = async () => {
		if (!email) {
			setError("Enter your email first.");
			return;
		}

		setLoading(true);
		setError(null);
		const response = await fetch("/api/auth/request-password-reset", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email,
				redirectTo: "/reset-password",
			}),
		});

		setLoading(false);
		setError(
			response.ok
				? "Check your email for a reset link."
				: "Password reset could not be sent.",
		);
	};

	return (
		<Card className="mx-auto max-w-sm ">
			<CardHeader>
				<CardTitle className="text-2xl">Login</CardTitle>
				<CardDescription>
					Enter your email below to login to your account
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleLogin}>
					<div className="grid gap-4">
						<div className="grid gap-2">
							<Label htmlFor="email">Email</Label>
							<Input
								id="email"
								type="email"
								name="email"
								placeholder="m@example.com"
								required
								value={email}
								onChange={(e) => setEmail(e.target.value)}
							/>
							{error && <div className="text-red-500 text-xs">{error}</div>}
						</div>
						<div className="grid gap-2">
							<div className="flex items-center">
								<Label htmlFor="password">Password</Label>
								<button
									type="button"
									onClick={handlePasswordReset}
									className="ml-auto inline-block text-sm underline"
								>
									Forgot your password?
								</button>
							</div>
							<Input
								id="password"
								type="password"
								name="password"
								required
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
						</div>
						<Button type="submit" className="w-full" disabled={loading}>
							{loading ? "Logging in..." : "Login"}
						</Button>
						<div className="grid grid-cols-2 gap-4">
							<Button
								variant="outline"
								className="w-full"
								disabled={loading}
								type="button"
								onClick={() => handleSocialLogin("google")}
							>
								Google
							</Button>
							<Button
								variant="outline"
								className="w-full"
								disabled={loading}
								type="button"
								onClick={() => handleSocialLogin("github")}
							>
								GitHub
							</Button>
						</div>
					</div>
					<div className="mt-4 text-center text-sm">
						Don&apos;t have an account?{" "}
						<Link href="/signup" className="underline">
							Sign up
						</Link>
					</div>
					<div className="mt-4 text-center text-sm">
						Continue as a{" "}
						<Link href="/" className="underline">
							Guest?
						</Link>
					</div>
				</form>
			</CardContent>
		</Card>
	);
}
