"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthFrame } from "@/features/auth/components/auth-frame";
import { afterSignup } from "@/features/auth/lib/callback-url";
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
					toast.success("Welcome to Keys!", {
						description: `We sent a verification link to ${email}.`,
					});
					router.replace(afterSignup(callbackURL));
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
		<AuthFrame
			tab={{ mode: "signup", loginHref, signupHref: "#" }}
			title="Create your account"
			description={<>Takes ten seconds. You can pick your @username later.</>}
		>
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
					<Button type="submit" size="lg" className="w-full" disabled={loading}>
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
					<p className="text-center text-xs text-muted-foreground">
						By signing up you agree to the{" "}
						<Link href="/terms" className="underline underline-offset-2">
							terms
						</Link>{" "}
						and{" "}
						<Link href="/privacy" className="underline underline-offset-2">
							privacy policy
						</Link>
						.
					</p>
				</div>
				<div className="mt-5 text-center text-sm text-muted-foreground">
					<Link
						href="/typing/practice"
						className="font-medium text-foreground underline-offset-4 hover:underline"
					>
						Skip for now — practice as a guest
					</Link>
				</div>
			</form>
		</AuthFrame>
	);
}
