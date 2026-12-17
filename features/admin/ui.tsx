"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { ApiError } from "@/types/api-error";
import { shortDay } from "./format";

/** Page heading for an admin section. */
export function AdminHeader({
	title,
	children,
}: {
	title: string;
	children?: React.ReactNode;
}) {
	return (
		<header>
			<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
			{children && (
				<p className="mt-1 max-w-3xl text-sm text-muted-foreground">
					{children}
				</p>
			)}
		</header>
	);
}

/** One number with a label, an optional comparison and a plain-words hint. */
export function Stat({
	label,
	value,
	sub,
	hint,
	tone,
}: {
	label: string;
	value: React.ReactNode;
	sub?: React.ReactNode;
	hint?: string;
	tone?: "good" | "warn";
}) {
	return (
		<div className="rounded-2xl border bg-card p-4">
			<dt className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</dt>
			<dd
				className={cn(
					"mt-1 font-mono text-2xl tabular-nums",
					tone === "good" && "text-success",
					tone === "warn" && "text-destructive",
				)}
			>
				{value}
			</dd>
			{sub && (
				<dd className="mt-0.5 text-xs text-muted-foreground tabular-nums">
					{sub}
				</dd>
			)}
			{hint && <dd className="mt-2 text-xs text-subtle">{hint}</dd>}
		</div>
	);
}

export function Stats({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<dl aria-label={label} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
			{children}
		</dl>
	);
}

/** A titled block, with what the numbers mean in a sentence or two. */
export function Panel({
	title,
	about,
	children,
	className,
}: {
	title: string;
	about?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<section
			aria-label={title}
			className={cn("rounded-2xl border bg-card p-4 sm:p-5", className)}
		>
			<h2 className="text-sm font-semibold">{title}</h2>
			{about && <p className="mt-1 text-xs text-muted-foreground">{about}</p>}
			<div className="mt-4">{children}</div>
		</section>
	);
}

/** "What's healthy" guidance under a panel. */
export function Guide({ children }: { children: React.ReactNode }) {
	return (
		<p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
			<span className="font-medium text-foreground">Reading it: </span>
			{children}
		</p>
	);
}

type Series = { key: string; label: string; className: string };

/**
 * Daily bars (stacked when there are several series), with a hidden table
 * of the same numbers for screen readers.
 */
export function DayBars<T extends { date: string }>({
	label,
	days,
	series,
}: {
	label: string;
	days: T[];
	series: Series[];
}) {
	const total = (d: T) =>
		series.reduce((a, s) => a + Number(d[s.key as keyof T] ?? 0), 0);
	const max = Math.max(1, ...days.map(total));
	return (
		<figure>
			<div
				aria-hidden
				className="flex h-32 items-end gap-[3px]"
				data-testid="day-bars"
			>
				{days.map((d) => (
					<div
						key={d.date}
						title={`${shortDay(d.date)}: ${series
							.map((s) => `${d[s.key as keyof T]} ${s.label}`)
							.join(", ")}`}
						className="flex min-w-0 flex-1 flex-col-reverse overflow-hidden rounded-t-sm bg-muted/50"
						style={{ height: "100%" }}
					>
						{series.map((s) => (
							<div
								key={s.key}
								className={s.className}
								style={{
									height: `${(Number(d[s.key as keyof T] ?? 0) / max) * 100}%`,
								}}
							/>
						))}
					</div>
				))}
			</div>
			<figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-subtle">
				<span>{days[0] && shortDay(days[0].date)}</span>
				{series.length > 1 && (
					<span className="flex gap-3">
						{series.map((s) => (
							<span key={s.key} className="inline-flex items-center gap-1">
								<span className={cn("h-2 w-2 rounded-sm", s.className)} />
								{s.label}
							</span>
						))}
					</span>
				)}
				<span>{days.at(-1) && `${shortDay(days.at(-1)!.date)} (today)`}</span>
			</figcaption>
			<table className="sr-only">
				<caption>{label}</caption>
				<thead>
					<tr>
						<th scope="col">Day</th>
						{series.map((s) => (
							<th key={s.key} scope="col">
								{s.label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{days.map((d) => (
						<tr key={d.date}>
							<th scope="row">{d.date}</th>
							{series.map((s) => (
								<td key={s.key}>{String(d[s.key as keyof T])}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</figure>
	);
}

/** Labelled horizontal bars, e.g. a mix of languages. */
export function ShareBars({
	label,
	rows,
	empty = "Not enough people yet to show a mix.",
	outOf,
}: {
	label: string;
	rows: { label: string; value: number | null; text: string }[];
	empty?: string;
	/** Draw bars against this (1 for shares); default: the largest row. */
	outOf?: number;
}) {
	if (!rows.length)
		return <p className="text-xs text-muted-foreground">{empty}</p>;
	const max = outOf ?? Math.max(1e-9, ...rows.map((r) => r.value ?? 0));
	return (
		<ul aria-label={label} className="space-y-1.5 text-sm">
			{rows.map((r) => (
				<li
					key={r.label}
					className="grid grid-cols-[minmax(0,9rem)_1fr_4rem] items-center gap-3"
				>
					<span className="truncate">{r.label}</span>
					<span aria-hidden className="h-2 rounded-full bg-muted">
						<span
							className="block h-2 rounded-full bg-primary/70"
							style={{ width: `${((r.value ?? 0) / max) * 100}%` }}
						/>
					</span>
					<span className="text-right font-mono text-xs tabular-nums">
						{r.text}
					</span>
				</li>
			))}
		</ul>
	);
}

/** Loading and error states shared by the admin pages. */
export function Loadable<T>({
	query,
	children,
}: {
	query: UseQueryResult<T>;
	children: (data: T) => React.ReactNode;
}) {
	if (query.isLoading)
		return (
			<div className="space-y-3">
				<Skeleton className="h-24 w-full" />
				<Skeleton className="h-48 w-full" />
			</div>
		);
	if (query.error || !query.data) {
		const forbidden =
			query.error instanceof ApiError && query.error.statusCode === 403;
		return (
			<p
				role="alert"
				className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground"
			>
				{forbidden ? "This area is for admins." : "Couldn't load the numbers."}
			</p>
		);
	}
	return <>{children(query.data)}</>;
}
