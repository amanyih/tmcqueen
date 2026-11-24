"use client";

import {
	ArrowRight,
	Flag,
	GraduationCap,
	Hand,
	TrendingUp,
} from "lucide-react";
import Link from "next/link";
import type { PracticeMetrics } from "../engine/metrics";

/** Shown above a new typist's first test. */
export function WelcomeBanner() {
	return (
		<section
			aria-label="Welcome"
			className="flex items-start gap-3 rounded-2xl border bg-card p-4"
		>
			<Hand className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
			<div className="text-sm">
				<p className="font-medium">Welcome to Keys. Start with one test.</p>
				<p className="mt-0.5 text-muted-foreground">
					It sets your baseline and finds the keys that slow you down. Just
					start typing; the clock starts with your first key.
				</p>
			</div>
		</section>
	);
}

const NEXT = [
	{
		href: "/typing/practice?kind=adaptive",
		icon: TrendingUp,
		title: "Adaptive practice",
		text: "Real words, chosen to hit the keys you just missed.",
	},
	{
		href: "/typing/practice?kind=lesson",
		icon: GraduationCap,
		title: "Lessons",
		text: "Learn touch typing a few letters at a time.",
	},
	{
		href: "/typing/race",
		icon: Flag,
		title: "Race",
		text: "Type against other people live.",
	},
];

/** A new typist's first result: their baseline and where to go next. */
export function FirstResult({ metrics }: { metrics: PracticeMetrics }) {
	const missed = metrics.worstKeys.slice(0, 3).map((k) => k.key);
	const slow = metrics.keys
		.filter((k) => k.avgLatency !== null && k.attempts >= 3)
		.sort((a, b) => (b.avgLatency ?? 0) - (a.avgLatency ?? 0))
		.map((k) => k.key)
		.filter((k) => !missed.includes(k))
		.slice(0, 3 - missed.length);
	const weak = [...missed, ...slow];

	return (
		<section
			aria-label="Your baseline"
			className="rounded-2xl border border-primary/30 bg-primary/[0.04] p-5 animate-fade-up"
		>
			<p className="text-xs uppercase tracking-wider text-subtle">
				Your baseline
			</p>
			<p className="mt-1 text-2xl font-semibold tracking-tight">
				<span className="font-mono">{Math.round(metrics.wpm)} wpm</span>{" "}
				<span className="text-base font-normal text-muted-foreground">
					at {Math.round(metrics.accuracy)}% accuracy
				</span>
			</p>
			{weak.length > 0 && (
				<p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
					Keys to work on:
					{weak.map((k) => (
						<span
							key={k}
							className="inline-flex h-7 min-w-7 items-center justify-center rounded-md border bg-card px-1.5 font-mono text-foreground"
						>
							{k}
						</span>
					))}
				</p>
			)}
			<p className="mt-2 text-sm text-muted-foreground">
				Everything you type from now on is measured against this, so you can see
				yourself improve on your profile.
			</p>
			<ul className="mt-4 grid gap-2 sm:grid-cols-3">
				{NEXT.map(({ href, icon: Icon, title, text }) => (
					<li key={href}>
						<Link
							href={href}
							className="group flex h-full flex-col rounded-xl border bg-card p-3 transition-colors hover:border-primary/40"
						>
							<span className="flex items-center gap-2 text-sm font-medium">
								<Icon className="h-4 w-4 text-primary" />
								{title}
								<ArrowRight className="ml-auto h-3.5 w-3.5 text-subtle transition-transform group-hover:translate-x-0.5" />
							</span>
							<span className="mt-1 text-xs text-muted-foreground">{text}</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
