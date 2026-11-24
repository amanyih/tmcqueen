"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Compass, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useTypingFocus } from "@/features/shared/store/preferences";
import { patch } from "@/lib/api-client";
import { useAccount } from "./use-account";

type Step = {
	/** `data-tour` of the element to point at; none = a centered card. */
	target?: string;
	/** Page the step lives on (the tour goes there). */
	path?: string;
	title: string;
	body: string;
};

const STEPS: Step[] = [
	{
		title: "Your baseline is in",
		body: "Want a one-minute look around? It shows where everything is. You can retake it any time from your account menu.",
	},
	{
		target: "modes",
		path: "/typing/practice",
		title: "Ways to practice",
		body: "Typing test measures your speed. Adaptive picks real words heavy in the keys you miss. Drills, lessons, book passages and your own text are here too.",
	},
	{
		target: "daily",
		title: "The daily challenge",
		body: "Thirty words, the same for everyone, every day. Your first run counts. Play daily to keep the flame lit and your streak growing.",
	},
	{
		target: "nav-race",
		title: "Race people",
		body: "Quick race puts you in a race within seconds (ghosts fill empty seats), or open a lobby and send friends the link.",
	},
	{
		target: "notifications",
		title: "Answer from here",
		body: "Friend requests and race invites land here. Accept, join or decline right in the notification.",
	},
	{
		target: "account",
		title: "You, your progress, your settings",
		body: "Your profile shows history, the keys you've improved and your badges. Settings has themes, keyboard, notifications and two-factor sign-in.",
	},
	{
		title: "You're all set",
		body: 'Go type. If something\'s broken or you have an idea, "Report a bug or idea" in the footer reaches us directly.',
	},
];

/** Saves the tour as done (or not) on the account, for every device. */
function useSaveTour() {
	const queryClient = useQueryClient();
	return useCallback(
		async (done: boolean) => {
			queryClient.setQueryData(["me"], (old: object | undefined) =>
				old
					? { ...old, tourDoneAt: done ? new Date().toISOString() : null }
					: old,
			);
			await patch("/user/me/preferences", { tourDone: done }).catch(
				() => undefined,
			);
			void queryClient.invalidateQueries({ queryKey: ["me"] });
		},
		[queryClient],
	);
}

/** "Take the tour" (account menu): shows it again. */
export function useRestartTour() {
	const save = useSaveTour();
	return () => void save(false);
}

type Rect = { top: number; left: number; width: number; height: number };

function findTarget(name?: string): Rect | null {
	if (!name) return null;
	const el = [
		...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`),
	].find((e) => e.offsetParent !== null);
	if (!el) return null;
	const r = el.getBoundingClientRect();
	return { top: r.top, left: r.left, width: r.width, height: r.height };
}

/**
 * The newcomer walkthrough: after the baseline test, a short spotlight
 * tour of the real interface. Shown once per account (any device); skip or
 * finish and it's done.
 */
export function Walkthrough() {
	const { signedIn, ready, tests, tourDone } = useAccount();
	const typing = useTypingFocus((s) => s.active);
	const router = useRouter();
	const pathname = usePathname();
	const save = useSaveTour();
	const [index, setIndex] = useState(0);
	const [rect, setRect] = useState<Rect | null>(null);
	const active =
		signedIn && ready && tourDone === false && (tests ?? 0) > 0 && !typing;
	const step = STEPS[index];

	// Go to the step's page, then find what it points at (it may render late).
	useEffect(() => {
		if (!active) return;
		if (step.path && pathname !== step.path) {
			router.push(step.path);
			return;
		}
		let tries = 0;
		const find = () => setRect(findTarget(step.target));
		find();
		const poll = setInterval(() => {
			tries++;
			find();
			if (tries > 15) clearInterval(poll);
		}, 200);
		return () => clearInterval(poll);
	}, [active, step, pathname, router]);

	useLayoutEffect(() => {
		if (!active || !step.target) return;
		const update = () => setRect(findTarget(step.target));
		window.addEventListener("resize", update);
		window.addEventListener("scroll", update, true);
		return () => {
			window.removeEventListener("resize", update);
			window.removeEventListener("scroll", update, true);
		};
	}, [active, step]);

	const finish = useCallback(() => {
		void save(true);
		setIndex(0);
	}, [save]);

	useEffect(() => {
		if (!active) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") finish();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [active, finish]);

	if (!active) return null;

	const pad = 6;
	const spot = step.target && rect ? rect : null;
	const cardWidth = Math.min(340, window.innerWidth - 24);
	const below = spot ? spot.top + spot.height + 220 < window.innerHeight : true;
	const cardStyle: React.CSSProperties = spot
		? {
				width: cardWidth,
				left: Math.max(
					12,
					Math.min(
						spot.left + spot.width / 2 - cardWidth / 2,
						window.innerWidth - cardWidth - 12,
					),
				),
				...(below
					? { top: spot.top + spot.height + pad + 12 }
					: { bottom: window.innerHeight - spot.top + pad + 12 }),
			}
		: {
				width: cardWidth,
				left: "50%",
				top: "50%",
				transform: "translate(-50%, -50%)",
			};
	const last = index === STEPS.length - 1;

	return (
		<div
			className="fixed inset-0 z-[60]"
			role="dialog"
			aria-modal="true"
			aria-labelledby="tour-title"
		>
			{spot ? (
				<div
					className="pointer-events-none fixed rounded-xl ring-2 ring-primary transition-all duration-200"
					style={{
						top: spot.top - pad,
						left: spot.left - pad,
						width: spot.width + pad * 2,
						height: spot.height + pad * 2,
						boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)",
					}}
				/>
			) : (
				<div className="fixed inset-0 bg-black/55" />
			)}
			<div
				className="fixed rounded-2xl border bg-popover p-5 text-popover-foreground shadow-2xl"
				style={cardStyle}
			>
				<div className="flex items-start justify-between gap-3">
					<p className="flex items-center gap-2 text-xs uppercase tracking-wider text-subtle">
						<Compass className="h-3.5 w-3.5 text-primary" />
						{index === 0 ? "Welcome" : `${index} of ${STEPS.length - 2}`}
					</p>
					<button
						type="button"
						onClick={finish}
						aria-label="Skip the tour"
						className="-mr-1 -mt-1 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
					>
						<X className="h-4 w-4" />
					</button>
				</div>
				<h2 id="tour-title" className="mt-2 font-semibold">
					{step.title}
				</h2>
				<p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
				<div className="mt-4 flex items-center justify-between gap-2">
					{index === 0 ? (
						<Button variant="ghost" size="sm" onClick={finish}>
							No thanks
						</Button>
					) : (
						<Button
							variant="ghost"
							size="sm"
							onClick={() => setIndex((i) => i - 1)}
						>
							Back
						</Button>
					)}
					<Button
						size="sm"
						onClick={() => (last ? finish() : setIndex((i) => i + 1))}
					>
						{index === 0 ? "Show me" : last ? "Start typing" : "Next"}
					</Button>
				</div>
			</div>
		</div>
	);
}
