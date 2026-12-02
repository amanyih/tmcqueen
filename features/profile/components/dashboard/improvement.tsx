"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import { languageInfo } from "@/features/shared/languages";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type KeyChange = {
	key: string;
	before: { latency: number | null; errorRate: number };
	after: { latency: number | null; errorRate: number };
	latencyChange: number | null;
	errorChange: number;
};

type Improvement = {
	language: string;
	tests: number;
	needed?: number;
	window?: number;
	wpm?: { before: number | null; after: number | null };
	keys: KeyChange[];
} | null;

/** Faster and cleaner both count; 1 point of error rate ≈ 10 ms. */
const gain = (k: KeyChange) => -(k.latencyChange ?? 0) - k.errorChange * 10;

function KeyRow({ k }: { k: KeyChange }) {
	const better = gain(k) > 0;
	return (
		<li className="grid grid-cols-[2rem_1fr_1fr] items-center gap-3 text-sm">
			<span className="flex h-8 w-8 items-center justify-center rounded-md border bg-surface font-mono text-sm">
				{k.key === " " ? "␣" : k.key}
			</span>
			<span className="font-mono tabular-nums text-muted-foreground">
				{k.before.latency ?? "–"} →{" "}
				<span className={cn(better ? "text-success" : "text-destructive")}>
					{k.after.latency ?? "–"} ms
				</span>
			</span>
			<span className="font-mono tabular-nums text-muted-foreground">
				{k.before.errorRate}% →{" "}
				<span
					className={cn(
						k.errorChange <= 0 ? "text-success" : "text-destructive",
					)}
				>
					{k.after.errorRate}%
				</span>
			</span>
		</li>
	);
}

/**
 * "Is practice working?": your keys in your first tests next to your latest
 * ones, so improvement is something you can see, not just a promise.
 */
export function ImprovementCard() {
	const { data } = useQuery({
		queryKey: ["me", "improvement"],
		queryFn: () => get<Improvement>("/dashboard/me/improvement"),
	});
	if (!data) return null;
	const language = languageInfo(data.language).name;

	if (data.needed) {
		const left = data.needed - data.tests;
		return (
			<section className="rounded-2xl border bg-card p-5">
				<h2 className="text-xs uppercase tracking-wider text-subtle">
					Since you started
				</h2>
				<p className="mt-2 text-sm text-muted-foreground">
					{left} more {language} test{left === 1 ? "" : "s"} and you&apos;ll
					see, key by key, how much faster and cleaner you&apos;ve become.
				</p>
			</section>
		);
	}

	const ranked = [...data.keys].sort((a, b) => gain(b) - gain(a));
	const improved = ranked.filter((k) => gain(k) > 0).slice(0, 5);
	const slipped = ranked
		.filter((k) => gain(k) < 0)
		.reverse()
		.slice(0, 3);
	const before = data.wpm?.before ?? null;
	const after = data.wpm?.after ?? null;
	const delta = before !== null && after !== null ? after - before : null;

	return (
		<section className="rounded-2xl border bg-card p-5">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<h2 className="text-xs uppercase tracking-wider text-subtle">
					Since you started · {language}
				</h2>
				<p className="text-xs text-muted-foreground">
					Your first {data.window} tests vs your latest {data.window}
				</p>
			</div>
			{delta !== null && (
				<p className="mt-2 flex items-center gap-2 text-lg">
					{delta >= 0 ? (
						<TrendingUp className="h-5 w-5 text-success" />
					) : (
						<TrendingDown className="h-5 w-5 text-destructive" />
					)}
					<span className="font-mono tabular-nums">
						{before} → {after} wpm
					</span>
					<span
						className={cn(
							"font-mono text-sm",
							delta >= 0 ? "text-success" : "text-destructive",
						)}
					>
						{delta >= 0 ? "+" : ""}
						{delta}
					</span>
				</p>
			)}
			{data.keys.length === 0 ? (
				<p className="mt-3 text-sm text-muted-foreground">
					Not enough presses of the same keys in both periods to compare yet.
				</p>
			) : (
				<div className="mt-4 grid gap-6 md:grid-cols-2">
					<div>
						<p className="mb-2 grid grid-cols-[2rem_1fr_1fr] gap-3 text-[11px] uppercase tracking-wider text-subtle">
							<span />
							<span>Speed</span>
							<span>Misses</span>
						</p>
						<p className="mb-2 text-sm font-medium">Most improved</p>
						<ul className="space-y-2">
							{improved.map((k) => (
								<KeyRow key={k.key} k={k} />
							))}
							{improved.length === 0 && (
								<li className="text-sm text-muted-foreground">None yet.</li>
							)}
						</ul>
					</div>
					<div>
						<p className="mb-2 hidden grid-cols-[2rem_1fr_1fr] gap-3 text-[11px] uppercase tracking-wider text-subtle md:grid">
							<span />
							<span>Speed</span>
							<span>Misses</span>
						</p>
						<p className="mb-2 text-sm font-medium">Needs work</p>
						<ul className="space-y-2">
							{slipped.map((k) => (
								<KeyRow key={k.key} k={k} />
							))}
							{slipped.length === 0 && (
								<li className="text-sm text-muted-foreground">
									Every key you type often got better.
								</li>
							)}
						</ul>
						<Link
							href="/typing/practice?kind=adaptive"
							className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
						>
							Practice your weak keys <ArrowRight className="h-4 w-4" />
						</Link>
					</div>
				</div>
			)}
		</section>
	);
}
