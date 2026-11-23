import { ArrowRight, Flag, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PracticeResults } from "@/features/practice/components/results/practice-results";
import { KIND_NAMES } from "@/features/profile/dashboard-types";
import { metricsFromResult } from "@/features/profile/lib/metrics-from-result";
import { resultCardImage } from "@/features/share/card-urls";
import {
	fetchSharedResult,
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
	const title = `${r.by.displayName} typed ${t.wpm} wpm`;
	const description = `${sharedTestLabel(t)} · ${t.accuracy}% accuracy${r.best ? " · personal best" : ""}. Can you beat it? Take the same test on Keys, no account needed.`;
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

	return (
		<main className="container flex-grow space-y-5 py-6 md:py-8">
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
