"use client";

import { Check, Copy, Loader2, Puzzle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { post } from "@/lib/api-client";
import { useAuthStore } from "@/store";

type Linked = {
	type: "keys:linked";
	ok: boolean;
	displayName?: string;
	error?: string;
};

/** Hands a token to the extension's content script on this page. */
function sendToExtension(token: string, ms = 5000): Promise<Linked | null> {
	return new Promise((resolve) => {
		const done = (answer: Linked | null) => {
			window.removeEventListener("message", onMessage);
			clearTimeout(timer);
			resolve(answer);
		};
		const onMessage = (event: MessageEvent) => {
			if (event.source !== window || event.origin !== location.origin) return;
			if ((event.data as Linked)?.type === "keys:linked") done(event.data);
		};
		const timer = setTimeout(() => done(null), ms);
		window.addEventListener("message", onMessage);
		window.postMessage({ type: "keys:link", token }, location.origin);
	});
}

/** Whether the extension's content script is on this page. */
function useExtensionHere() {
	const [here, setHere] = useState(false);
	useEffect(() => {
		const onMessage = (event: MessageEvent) => {
			if (event.source !== window || event.origin !== location.origin) return;
			if (event.data?.type === "keys:here") setHere(true);
		};
		window.addEventListener("message", onMessage);
		window.postMessage({ type: "keys:ping" }, location.origin);
		return () => window.removeEventListener("message", onMessage);
	}, []);
	return here;
}

type State =
	| { step: "ready" }
	| { step: "linking" }
	| { step: "linked"; name: string }
	| { step: "code"; token: string; why: string };

/**
 * Links the Keys browser extension in this browser to the signed-in
 * account. With the extension here, one click; otherwise a code to paste
 * into it.
 */
export function LinkExtension() {
	const user = useAuthStore((s) => s.user);
	const loading = useAuthStore((s) => s.isLoading);
	const here = useExtensionHere();
	const [state, setState] = useState<State>({ step: "ready" });
	const [error, setError] = useState<string | null>(null);
	const [copied, setCopied] = useState(false);
	const busy = useRef(false);

	const start = async () => {
		if (busy.current) return;
		busy.current = true;
		setError(null);
		setState({ step: "linking" });
		try {
			const { token } = await post<object, { token: string }>(
				"/extension/links",
				{},
			);
			const answer = here ? await sendToExtension(token) : null;
			if (answer?.ok) {
				setState({ step: "linked", name: answer.displayName ?? "you" });
			} else {
				setState({
					step: "code",
					token,
					why: answer
						? `The extension said: ${answer.error ?? "it couldn't link"}`
						: here
							? "The extension didn't answer."
							: "The extension isn't on this page.",
				});
			}
		} catch (e) {
			setState({ step: "ready" });
			setError(e instanceof Error ? e.message : "Couldn't link.");
		} finally {
			busy.current = false;
		}
	};

	return (
		<section
			aria-label="Link the extension"
			className="mx-auto max-w-lg rounded-2xl border bg-card p-6"
		>
			<div className="flex items-center gap-3">
				<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
					<Puzzle className="h-5 w-5" />
				</div>
				<div>
					<h1 className="text-lg font-semibold">Link the Keys extension</h1>
					<p className="text-sm text-muted-foreground">
						What you type in the extension tunes Smart practice here. It never
						counts for bests or leaderboards.
					</p>
				</div>
			</div>

			<div className="mt-6 space-y-3 text-sm" aria-live="polite">
				{loading ? (
					<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
				) : !user ? (
					<>
						<p>Sign in to the account you want to link.</p>
						<Button asChild>
							<Link href="/login?callbackURL=/extension/link">Sign in</Link>
						</Button>
					</>
				) : state.step === "linked" ? (
					<p className="flex items-center gap-2" data-testid="link-done">
						<Check className="h-4 w-4 text-emerald-600" />
						Linked to {state.name}. Results already in the extension are on
						their way. You can close this tab.
					</p>
				) : state.step === "code" ? (
					<>
						<p className="text-muted-foreground">{state.why}</p>
						<p>
							Open the extension, go to <strong>Settings</strong> and paste this
							code under <strong>Account</strong>. It works once.
						</p>
						<div className="flex gap-2">
							<code
								className="min-w-0 flex-1 truncate rounded-md border bg-muted px-3 py-2 font-mono text-xs"
								data-testid="link-code"
							>
								{state.token}
							</code>
							<Button
								variant="outline"
								onClick={() =>
									void navigator.clipboard
										?.writeText(state.token)
										.then(() => setCopied(true))
								}
							>
								{copied ? (
									<Check className="mr-2 h-4 w-4" />
								) : (
									<Copy className="mr-2 h-4 w-4" />
								)}
								{copied ? "Copied" : "Copy"}
							</Button>
						</div>
					</>
				) : (
					<>
						<p>
							Signed in as <strong>@{user.username}</strong>.{" "}
							{here
								? "The extension is installed in this browser."
								: "Install the extension first, or get a code to paste into it."}
						</p>
						<Button
							disabled={state.step === "linking"}
							onClick={() => void start()}
						>
							{state.step === "linking" && (
								<Loader2 className="mr-2 h-4 w-4 animate-spin" />
							)}
							{here ? "Link this browser" : "Get a link code"}
						</Button>
						{error && (
							<p role="alert" className="text-destructive">
								{error}
							</p>
						)}
					</>
				)}
			</div>
		</section>
	);
}
