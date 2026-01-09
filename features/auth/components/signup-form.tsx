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

export default function SignupForm() {
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const router = useRouter();

	const handleSignup = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		await authClient.signUp.email(
			{
				email,
				password,
				name,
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

	return (
		<Card className="mx-auto max-w-sm">
			<CardHeader>
				<CardTitle className="text-2xl">Sign up for an account</CardTitle>
				<CardDescription>
					Enter your information below to create an account
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSignup}>
					<div className="grid gap-4">
						<div className="grid gap-2">
							<Label htmlFor="name">Name</Label>
							<Input
								id="name"
								type="text"
								placeholder="John Doe"
								required
								value={name}
								onChange={(e) => setName(e.target.value)}
							/>
						</div>
						<div className="grid gap-2">
							<Label htmlFor="email">Email</Label>
							<Input
								id="email"
								type="email"
								placeholder="m@example.com"
								required
								value={email}
								onChange={(e) => setEmail(e.target.value)}
							/>
						</div>
						<div className="grid gap-2">
							<div className="flex items-center">
								<Label htmlFor="password">Password</Label>
							</div>
							<Input
								id="password"
								type="password"
								required
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
						</div>
						{error && <div className="text-red-500 text-xs">{error}</div>}
						<Button type="submit" className="w-full" disabled={loading}>
							{loading ? "Signing up..." : "Sign up"}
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
						Already have an account?{" "}
						<Link href="/login" className="underline">
							Login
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
