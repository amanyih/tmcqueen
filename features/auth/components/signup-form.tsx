"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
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

const MIN_PASSWORD = 8;

type Props = {
	callbackURL: string;
	socialProviders: SocialProvider[];
};

export default function SignupForm({ callbackURL, socialProviders }: Props) {
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState<FormMessageState | null>(null);
	const router = useRouter();

	const fail = (text: string) => {
		setMessage({ kind: "error", text });
		setLoading(false);
	};

	const handleSignup = async (e: React.FormEvent) => {
		e.preventDefault();
		if (password.length < MIN_PASSWORD) {
			fail(`Password must be at least ${MIN_PASSWORD} characters.`);
			return;
		}
		setLoading(true);
		setMessage(null);
		await authClient.signUp.email(
			{ email, password, name, callbackURL },
			{
				onSuccess: () => {
					toast.success("Welcome to TMQueen!", {
						description: `We sent a verification link to ${email}.`,
					});
					router.replace(callbackURL);
					router.refresh();
				},
				onError: (ctx) => fail(ctx.error.message),
			},
		);
	};

	const loginHref =
		callbackURL === "/typing/practice"
			? "/login"
			: `/login?callbackURL=${encodeURIComponent(callbackURL)}`;

	return (
		<Card className="mx-auto w-full max-w-sm border-border/80 bg-card/90 shadow-xl shadow-black/[0.03] backdrop-blur">
			<CardHeader>
				<CardTitle className="text-xl">Create your account</CardTitle>
				<CardDescription>
					Takes ten seconds. You can pick your @username later.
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
								autoComplete="name"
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
								autoComplete="email"
								placeholder="m@example.com"
								required
								value={email}
								onChange={(e) => setEmail(e.target.value)}
							/>
						</div>
						<div className="grid gap-2">
							<Label htmlFor="password">Password</Label>
							<Input
								id="password"
								type="password"
								autoComplete="new-password"
								required
								minLength={MIN_PASSWORD}
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
							<p className="text-xs text-muted-foreground">
								At least {MIN_PASSWORD} characters.
							</p>
						</div>
						<FormMessage message={message} />
						<Button type="submit" className="w-full" disabled={loading}>
							{loading ? "Signing up..." : "Sign up"}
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
						Already have an account?{" "}
						<Link href={loginHref} className="underline">
							Login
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
