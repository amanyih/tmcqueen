"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Compass, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { create } from "zustand";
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
		title: "A quick tour of Keys",
		body: "Two minutes across the site: practice, the daily challenge, races, your profile and settings. Skip any time; you can retake it from Settings › Help.",
	},
	{
		target: "modes",
		path: "/typing/practice",
		title: "Ways to practice",
		body: "Typing test measures your speed. Adaptive picks real words heavy in the keys you miss. Drills, lessons, book passages and your own text are here too.",
	},
	{
		target: "test-setup",
		path: "/typing/practice",
		title: "Set up the test",
		body: "Choose the length (time or words), the language, and whether to add punctuation and numbers. Tab then Enter restarts; Esc starts a new round.",
	},
	{
		target: "daily-board",
		path: "/daily",
		title: "The daily challenge",
		body: "Thirty words, the same for everyone, every day; your first run counts. See everyone or just your friends. The flame by the theme button is your streak.",
	},
	{
		target: "quick-race",
		path: "/typing/race",
		title: "Race in seconds",
		body: "Quick race drops you into a race that starts by itself. Ghosts (replays of real runs) fill empty seats, so you never wait alone.",
	},
	{
		target: "create-race",
		path: "/typing/race",
		title: "Your own lobby",
		body: "Pick a template and how the winner is decided, then invite friends by @username or send the link. Guests can join without an account.",
	},
	{
		target: "profile",
		path: "/profile",
		title: "Your profile",
		body: "Your XP and level, badges (each one adds XP), history and the keys you've improved. Edit your name, @username and avatar here.",
	},
	{
		target: "appearance",
		path: "/settings",
		title: "Make it yours",
		body: "Choose light or dark and a color scheme, including high contrast. Just below: the typing font, caret, text size and the keyboard guide.",
	},
	{
		target: "theme-toggle",
		path: "/settings",
		title: "Light or dark, anywhere",
		body: "This button switches between light, dark and your system setting from any page.",
	},
	{
		target: "security",
		path: "/settings",
		title: "Keep your account safe",
		body: "Turn on two-factor sign-in with an authenticator app. It also earns the Locked In badge.",
	},
	{
		title: "You're all set",
		body: 'Go type. Something broken or an idea? Settings › Help, or "Report a bug or idea" in the footer, reaches us directly.',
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

/** Set when someone asks for the tour (it then runs even before a test). */
const useTourRequest = create<{
	requested: boolean;
	set: (requested: boolean) => void;
}>((set) => ({ requested: false, set: (requested) => set({ requested }) }));

/** "Take the tour" (Settings › Help): shows it again, right away. */
export function useRestartTour() {
	const save = useSaveTour();
	const request = useTourRequest((s) => s.set);
	return () => {
		request(true);
		void save(false);
	};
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
	const requested = useTourRequest((s) => s.requested);
	const setRequested = useTourRequest((s) => s.set);
	// On its own it waits for the baseline test; asked for, it runs now.
	const active =
		signedIn &&
		ready &&
		tourDone === false &&
		((tests ?? 0) > 0 || requested) &&
		!typing;
	const step = STEPS[index];

	// Go to the step's page, then find what it points at (it may render late).
	useEffect(() => {
		if (!active) return;
		if (step.path && pathname !== step.path) {
			router.push(step.path);
			return;
		}
		let tries = 0;
		let scrolled = false;
		const find = () => {
			// The first time it's found, bring it into view (tall sections
			// from their top).
			if (!scrolled && step.target) {
				const el = [
					...document.querySelectorAll<HTMLElement>(
						`[data-tour="${step.target}"]`,
					),
				].find((e) => e.offsetParent !== null);
				if (el) {
					scrolled = true;
					const tall = el.offsetHeight > window.innerHeight * 0.5;
					el.scrollIntoView({ block: tall ? "start" : "center" });
				}
			}
			setRect(findTarget(step.target));
		};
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
		setRequested(false);
		setIndex(0);
	}, [save, setRequested]);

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
	// Below the target if it fits, else above, else (a tall target) pinned
	// to the bottom of the screen over it.
	const below = spot ? spot.top + spot.height + 230 < window.innerHeight : true;
	const above = spot ? spot.top > 250 : false;
	const left = spot
		? Math.max(
				12,
				Math.min(
					spot.left + spot.width / 2 - cardWidth / 2,
					window.innerWidth - cardWidth - 12,
				),
			)
		: 0;
	const cardStyle: React.CSSProperties = !spot
		? {
				width: cardWidth,
				left: "50%",
				top: "50%",
				transform: "translate(-50%, -50%)",
			}
		: below
			? { width: cardWidth, left, top: spot.top + spot.height + pad + 12 }
			: above
				? {
						width: cardWidth,
						left,
						bottom: window.innerHeight - spot.top + pad + 12,
					}
				: { width: cardWidth, left, bottom: 16 };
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
						{index === 0 ? "Tour" : `${index} of ${STEPS.length - 2}`}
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
