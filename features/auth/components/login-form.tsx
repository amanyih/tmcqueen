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
import type { SocialProvider } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";
import { FormMessage, type FormMessageState } from "./form-message";
import { SocialButtons } from "./social-buttons";

type Props = {
	callbackURL: string;
	socialProviders: SocialProvider[];
};

export function LoginForm({ callbackURL, socialProviders }: Props) {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState<FormMessageState | null>(null);
	const router = useRouter();

	const fail = (text: string) => {
		setMessage({ kind: "error", text });
		setLoading(false);
	};

	const handleLogin = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setMessage(null);
		await authClient.signIn.email(
			{ email, password },
			{
				onSuccess: () => {
					router.replace(callbackURL);
					router.refresh();
				},
				onError: (ctx) => fail(ctx.error.message),
			},
		);
	};

	const handlePasswordReset = async () => {
		if (!email) {
			fail("Enter your email above first.");
			return;
		}

		setLoading(true);
		setMessage(null);
		const { error } = await authClient.requestPasswordReset({
			email,
			redirectTo: "/reset-password",
		});
		setLoading(false);
		setMessage(
			error
				? { kind: "error", text: "Password reset could not be sent." }
				: {
						kind: "success",
						text: "If that account exists, a reset link is on its way.",
					},
		);
	};

	const signupHref =
		callbackURL === "/typing/practice"
			? "/signup"
			: `/signup?callbackURL=${encodeURIComponent(callbackURL)}`;

	return (
		<Card className="mx-auto w-full max-w-sm border-border/80 bg-card/90 shadow-xl shadow-black/[0.03] backdrop-blur">
			<CardHeader>
				<CardTitle className="text-xl">Welcome back</CardTitle>
				<CardDescription>
					Sign in to save results, climb the leaderboard and race friends.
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
								autoComplete="email"
								placeholder="m@example.com"
								required
								value={email}
								onChange={(e) => setEmail(e.target.value)}
							/>
						</div>
						<div className="grid gap-2">
							<div className="flex items-center">
								<Label htmlFor="password">Password</Label>
								<button
									type="button"
									onClick={handlePasswordReset}
									disabled={loading}
									className="ml-auto inline-block text-sm underline"
								>
									Forgot your password?
								</button>
							</div>
							<Input
								id="password"
								type="password"
								name="password"
								autoComplete="current-password"
								required
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
						</div>
						<FormMessage message={message} />
						<Button type="submit" className="w-full" disabled={loading}>
							{loading ? "Logging in..." : "Login"}
						</Button>
						<SocialButtons
							providers={socialProviders}
							callbackURL={callbackURL}
							disabled={loading}
							onStart={() => {
								setLoading(true);
								setMessage(null);
							}}
							onError={fail}
						/>
					</div>
					<div className="mt-4 text-center text-sm">
						Don&apos;t have an account?{" "}
						<Link href={signupHref} className="underline">
							Sign up
						</Link>
					</div>
					<div className="mt-4 text-center text-sm">
						Or{" "}
						<Link href="/typing/practice" className="underline">
							practice as a guest
						</Link>
					</div>
				</form>
			</CardContent>
		</Card>
	);
}
