import { ArrowRight, Flag, Flame, ListOrdered, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PracticeResults } from "@/features/practice/components/results/practice-results";
import { KIND_NAMES } from "@/features/profile/dashboard-types";
import { metricsFromResult } from "@/features/profile/lib/metrics-from-result";
import { resultCardImage } from "@/features/share/card-urls";
import {
	fetchSharedResult,
	sharedDailyFrom,
	sharedTestFrom,
} from "@/features/share/shared-result";
import { sameTestHref, sharedTestLabel } from "@/features/share/test-share";
import { UserAvatar } from "@/features/shared/components/user-avatar";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { id } = await params;
	const r = await fetchSharedResult(id);
	if (!r) return { title: "Result not found" };
	const t = sharedTestFrom(r);
	const daily = sharedDailyFrom(r);
	const title = daily
		? `${r.by.displayName} · Daily Challenge, ${daily.month} ${daily.day}: ${t.wpm} wpm`
		: `${r.by.displayName} typed ${t.wpm} wpm`;
	const description = daily
		? [
				daily.rank ? `#${daily.rank} of ${daily.entrants}` : null,
				`${t.accuracy}% accuracy`,
				daily.streak > 1 ? `${daily.streak}-day streak` : null,
			]
				.filter(Boolean)
				.join(" · ") +
			". Everyone gets the same words today. Play the daily on Keys, no account needed."
		: `${sharedTestLabel(t)} · ${t.accuracy}% accuracy${r.best ? " · personal best" : ""}. Can you beat it? Take the same test on Keys, no account needed.`;
	const image = resultCardImage(id);
	return {
		title,
		description,
		openGraph: {
			title,
			description,
			images: [{ url: image, width: 1200, height: 630 }],
		},
		twitter: {
			card: "summary_large_image",
			title,
			description,
			images: [image],
		},
	};
}

/** A shared practice result: who typed it, the full lap report, and a challenge. */
export default async function SharedResultPage({ params }: Props) {
	const { id } = await params;
	const r = await fetchSharedResult(id);
	if (!r) notFound();
	const t = sharedTestFrom(r);
	const date = new Date(r.createdAt).toLocaleDateString("en-US", {
		dateStyle: "medium",
		timeZone: "UTC",
	});
	const who = r.by.username ? (
		<Link
			href={`/u/${r.by.username}`}
			className="underline-offset-4 hover:underline"
		>
			{r.by.displayName}
		</Link>
	) : (
		r.by.displayName
	);

	const daily = sharedDailyFrom(r);

	return (
		<main className="container flex-grow space-y-5 py-6 md:py-8">
			{daily ? (
				<section
					aria-label="Daily challenge result"
					className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-foreground p-5 text-background"
				>
					<div className="flex min-w-0 items-center gap-4">
						<div className="flex w-16 shrink-0 flex-col items-center overflow-hidden rounded-xl border border-background/20">
							<span className="w-full bg-primary py-0.5 text-center text-xs font-semibold uppercase tracking-wider text-primary-foreground">
								{daily.month}
							</span>
							<span className="font-mono text-2xl font-semibold leading-tight">
								{daily.day}
							</span>
						</div>
						<div className="min-w-0">
							<p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
								Daily challenge · {daily.weekday}
							</p>
							<h1 className="text-xl font-semibold tracking-tight">
								{who} typed <span className="font-mono">{t.wpm} wpm</span>
							</h1>
							<p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-background/70">
								<span className="inline-flex items-center gap-1 rounded-full bg-background/10 px-2 py-0.5">
									<ListOrdered className="h-3.5 w-3.5" />
									{daily.rank
										? `#${daily.rank} of ${daily.entrants}`
										: daily.counted
											? "Not ranked"
											: "Practice run"}
								</span>
								{daily.streak > 0 && (
									<span className="inline-flex items-center gap-1 rounded-full bg-background/10 px-2 py-0.5">
										<Flame className="h-3.5 w-3.5 text-primary" />
										{daily.streak}-day streak
									</span>
								)}
								<span>
									{t.accuracy}% accuracy · {daily.language}
								</span>
							</p>
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<Link
							href="/typing/practice?kind=daily"
							className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
						>
							Play today&apos;s daily <ArrowRight className="h-4 w-4" />
						</Link>
						<Link
							href="/daily"
							className="inline-flex h-10 items-center gap-2 rounded-lg border border-background/25 px-4 text-sm font-medium transition-colors hover:bg-background/10"
						>
							<ListOrdered className="h-4 w-4" /> See the board
						</Link>
					</div>
				</section>
			) : (
				<section
					aria-label="Shared result"
					className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-5"
				>
					<div className="flex min-w-0 items-center gap-3">
						<UserAvatar
							name={r.by.displayName}
							avatar={r.by.avatar}
							className="h-11 w-11"
						/>
						<div className="min-w-0">
							<h1 className="text-xl font-semibold tracking-tight">
								{who} typed{" "}
								<span className="font-mono text-primary">{t.wpm} wpm</span>
							</h1>
							<p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
								{sharedTestLabel(t)} · {t.accuracy}% accuracy · {date}
								{r.best && (
									<span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
										<Trophy className="h-3 w-3" /> Personal best
									</span>
								)}
							</p>
						</div>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<span className="mr-1 text-sm font-medium">Can you beat it?</span>
						<Link
							href={sameTestHref(t)}
							className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
						>
							Take the same test <ArrowRight className="h-4 w-4" />
						</Link>
						<Link
							href="/typing/race"
							className="inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-colors hover:bg-accent"
						>
							<Flag className="h-4 w-4" /> Race a friend
						</Link>
					</div>
				</section>
			)}

			<PracticeResults
				metrics={metricsFromResult(r)}
				test={{
					mode: t.mode,
					subMode: r.submode,
					language: r.testLanguage,
					punctuation: r.punctuation,
					numbers: r.numbers,
					kind: r.kind === "free" ? undefined : KIND_NAMES[r.kind],
				}}
				save="saved"
				saved={{ date }}
			/>

			<p className="text-center text-sm text-muted-foreground">
				Keys is free typing practice and live races. No account needed.{" "}
				<Link
					href="/typing/practice"
					className="font-medium text-foreground underline-offset-4 hover:underline"
				>
					Start typing
				</Link>
			</p>
		</main>
	);
}
