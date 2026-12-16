"use client";

import {
	ArrowDown,
	ArrowUp,
	ChevronLeft,
	ChevronRight,
	Trophy,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RatingChange } from "@/features/race/components/rating-change";
import {
	ChipGroup,
	DateRangeFilter,
	Rail,
} from "@/features/shared/components/filters";
import { LanguageButton } from "@/features/shared/components/language-button";
import { LanguageSelect } from "@/features/shared/components/language-select";
import { languageInfo } from "@/features/shared/languages";
import { cn } from "@/lib/utils";
import { KIND_NAMES } from "../dashboard-types";
import { testLabel } from "../format";
import {
	type HistoryFilters,
	useHistory,
	useRaceHistory,
	type Who,
} from "../hooks/use-dashboard";
import { tabClass, tabListClass } from "./profile-section";

const LIMIT = 25;

const dateTime = (iso: string) =>
	new Date(iso).toLocaleString(undefined, {
		month: "short",
		day: "numeric",
		year: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});

function Pager({
	page,
	total,
	limit,
	onPage,
}: {
	page: number;
	total: number;
	limit: number;
	onPage: (page: number) => void;
}) {
	const last = Math.max(0, Math.ceil(total / limit) - 1);
	const from = total ? page * limit + 1 : 0;
	const to = Math.min(total, (page + 1) * limit);
	return (
		<nav
			aria-label="Pages"
			className="flex items-center justify-between gap-3 text-sm"
		>
			<span className="text-muted-foreground">
				{from}–{to} of {total}
			</span>
			<div className="flex gap-1">
				<button
					type="button"
					aria-label="Previous page"
					disabled={page <= 0}
					onClick={() => onPage(page - 1)}
					className="rounded-lg border p-1.5 transition-colors hover:bg-accent disabled:opacity-40"
				>
					<ChevronLeft className="h-4 w-4" />
				</button>
				<button
					type="button"
					aria-label="Next page"
					disabled={page >= last}
					onClick={() => onPage(page + 1)}
					className="rounded-lg border p-1.5 transition-colors hover:bg-accent disabled:opacity-40"
				>
					<ChevronRight className="h-4 w-4" />
				</button>
			</div>
		</nav>
	);
}

type Sort = HistoryFilters["sort"];

function SortHeader({
	label,
	field,
	filters,
	onSort,
	className,
}: {
	label: string;
	field: Sort;
	filters: HistoryFilters;
	onSort: (field: Sort) => void;
	className?: string;
}) {
	const active = filters.sort === field;
	const Icon = filters.order === "asc" ? ArrowUp : ArrowDown;
	return (
		<th
			scope="col"
			className={cn("px-3 py-2 font-normal", className)}
			aria-sort={
				active ? (filters.order === "asc" ? "ascending" : "descending") : "none"
			}
		>
			<button
				type="button"
				onClick={() => onSort(field)}
				className={cn(
					"inline-flex items-center gap-1 hover:text-foreground",
					active && "text-foreground",
				)}
			>
				{label}
				{active && <Icon className="h-3 w-3" />}
			</button>
		</th>
	);
}

const LENGTHS = {
	TIME: [15, 30, 60, 120],
	WORDS: [10, 25, 50, 100],
} as const;

const DEFAULT_FILTERS: HistoryFilters = {
	page: 0,
	limit: LIMIT,
	sort: "date",
	order: "desc",
};

/** Practice filters in the left rail: chips, language and date range. */
function PracticeFilters({
	filters,
	set,
	total,
}: {
	filters: HistoryFilters;
	set: (update: Partial<HistoryFilters>) => void;
	total?: number;
}) {
	const active = Boolean(
		filters.kind ||
			filters.mode ||
			filters.language ||
			filters.from ||
			filters.to,
	);
	const mode = filters.mode as keyof typeof LENGTHS | undefined;
	return (
		<Rail
			title="Filters"
			action={
				active ? (
					<button
						type="button"
						onClick={() =>
							set({
								kind: undefined,
								mode: undefined,
								submode: undefined,
								language: undefined,
								from: undefined,
								to: undefined,
							})
						}
						className="text-xs text-muted-foreground hover:text-foreground"
					>
						Clear filters
					</button>
				) : undefined
			}
		>
			<div className="space-y-5">
				<ChipGroup
					label="Practice"
					value={filters.kind}
					allLabel="All"
					options={[
						{ value: "ranked", label: "Counts for bests" },
						...Object.entries(KIND_NAMES).map(([value, label]) => ({
							value,
							label,
						})),
					]}
					onChange={(kind) => set({ kind })}
				/>
				<ChipGroup
					label="Test"
					value={mode}
					allLabel="Any"
					options={[
						{ value: "TIME", label: "Timed" },
						{ value: "WORDS", label: "Word count" },
					]}
					onChange={(next) => set({ mode: next, submode: undefined })}
				/>
				{mode && (
					<ChipGroup
						label={mode === "TIME" ? "Length (seconds)" : "Length (words)"}
						value={filters.submode}
						allLabel="Any"
						options={LENGTHS[mode].map((n) => ({
							value: n,
							label: mode === "TIME" ? `${n}s` : String(n),
						}))}
						onChange={(submode) => set({ submode })}
					/>
				)}
				<div className="space-y-1.5">
					<p className="text-sm text-muted-foreground">Language</p>
					<div className="flex flex-wrap items-center gap-2">
						<LanguageSelect
							value={filters.language ?? ""}
							onChange={(language) => set({ language })}
						>
							<LanguageButton
								language={filters.language ?? "english"}
								label="Language filter"
								display={filters.language ? undefined : "All languages"}
							/>
						</LanguageSelect>
						{filters.language && (
							<button
								type="button"
								onClick={() => set({ language: undefined })}
								className="text-xs text-muted-foreground hover:text-foreground"
							>
								All languages
							</button>
						)}
					</div>
				</div>
				<DateRangeFilter
					value={{ from: filters.from, to: filters.to }}
					onChange={({ from, to }) => set({ from, to })}
				/>
				{total !== undefined && (
					<p className="border-t pt-3 text-xs text-muted-foreground">
						<span className="font-mono text-foreground">{total}</span>{" "}
						{total === 1 ? "test matches" : "tests match"}
					</p>
				)}
			</div>
		</Rail>
	);
}

function PracticeHistory({
	who,
	linkRows,
	filters,
	set,
	setPage,
}: {
	who: Who;
	linkRows: boolean;
	filters: HistoryFilters;
	set: (update: Partial<HistoryFilters>) => void;
	setPage: (page: number) => void;
}) {
	const router = useRouter();
	const query = useHistory(who, filters);
	const onSort = (field: Sort) =>
		set({
			sort: field,
			order:
				filters.sort === field && filters.order === "desc" ? "asc" : "desc",
		});

	return (
		<div className="space-y-4">
			<div className="overflow-x-auto rounded-2xl border bg-card">
				<table className="w-full min-w-[44rem] text-sm">
					<caption className="sr-only">Practice history</caption>
					<thead className="border-b text-left text-xs text-muted-foreground">
						<tr>
							<SortHeader
								label="Date"
								field="date"
								filters={filters}
								onSort={onSort}
							/>
							<th scope="col" className="px-3 py-2 font-normal">
								Practice
							</th>
							<th scope="col" className="px-3 py-2 font-normal">
								Test
							</th>
							<SortHeader
								label="WPM"
								field="wpm"
								filters={filters}
								onSort={onSort}
								className="text-right"
							/>
							<th scope="col" className="px-3 py-2 text-right font-normal">
								Raw
							</th>
							<SortHeader
								label="Accuracy"
								field="accuracy"
								filters={filters}
								onSort={onSort}
								className="text-right"
							/>
							<th scope="col" className="px-3 py-2 text-right font-normal">
								Consistency
							</th>
							<SortHeader
								label="Time"
								field="duration"
								filters={filters}
								onSort={onSort}
								className="text-right"
							/>
						</tr>
					</thead>
					<tbody>
						{!query.data
							? Array.from({ length: 6 }, (_, i) => (
									<tr key={`s${i}`}>
										<td colSpan={8} className="px-3 py-2">
											<Skeleton className="h-5 w-full" />
										</td>
									</tr>
								))
							: query.data.items.map((r) => (
									<tr
										key={r.id}
										className={cn(
											"border-t first:border-t-0",
											linkRows &&
												"cursor-pointer transition-colors hover:bg-accent/60",
										)}
										onClick={
											linkRows
												? () => router.push(`/profile/history/${r.id}`)
												: undefined
										}
									>
										<td className="whitespace-nowrap px-3 py-2">
											{linkRows ? (
												<Link
													href={`/profile/history/${r.id}`}
													className="hover:underline"
													onClick={(e) => e.stopPropagation()}
												>
													{dateTime(r.createdAt)}
												</Link>
											) : (
												dateTime(r.createdAt)
											)}
										</td>
										<td className="px-3 py-2">
											{KIND_NAMES[r.kind] ?? r.kind}
											{r.flagged && (
												<span
													className="ml-1.5 rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
													title="This result's rhythm looked typed by a script, so it isn't ranked or counted toward bests and badges."
												>
													Not ranked
												</span>
											)}
										</td>
										<td className="whitespace-nowrap px-3 py-2 text-muted-foreground">
											{testLabel(r.mode, r.submode)} ·{" "}
											{languageInfo(r.testLanguage).name}
											{r.punctuation && " · punct"}
											{r.numbers && " · 123"}
										</td>
										<td className="px-3 py-2 text-right font-mono tabular-nums">
											{Math.round(r.wpm)}
										</td>
										<td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">
											{Math.round(r.rawWpm)}
										</td>
										<td className="px-3 py-2 text-right font-mono tabular-nums">
											{r.accuracy.toFixed(1)}%
										</td>
										<td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">
											{r.consistency ? `${Math.round(r.consistency)}%` : "–"}
										</td>
										<td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">
											{Math.round(r.duration / 1000)}s
										</td>
									</tr>
								))}
						{query.data && !query.data.items.length && (
							<tr>
								<td
									colSpan={8}
									className="px-3 py-10 text-center text-muted-foreground"
								>
									{filters.kind ||
									filters.mode ||
									filters.language ||
									filters.from ||
									filters.to ? (
										"No results match these filters."
									) : (
										<>
											No results yet.{" "}
											<Link
												href="/typing/practice"
												className="font-medium text-foreground underline-offset-4 hover:underline"
											>
												Take a typing test
											</Link>
										</>
									)}
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>
			{query.data && (
				<Pager
					page={filters.page}
					total={query.data.total}
					limit={LIMIT}
					onPage={setPage}
				/>
			)}
		</div>
	);
}

function RaceHistory({ who }: { who: Who }) {
	const [page, setPage] = useState(0);
	const query = useRaceHistory(who, page, LIMIT);
	return (
		<div className="space-y-4">
			<div className="overflow-x-auto rounded-2xl border bg-card">
				<table className="w-full min-w-[40rem] text-sm">
					<caption className="sr-only">Race history</caption>
					<thead className="border-b text-left text-xs text-muted-foreground">
						<tr>
							<th scope="col" className="px-3 py-2 font-normal">
								Date
							</th>
							<th scope="col" className="px-3 py-2 font-normal">
								Race
							</th>
							<th scope="col" className="px-3 py-2 font-normal">
								Place
							</th>
							<th scope="col" className="px-3 py-2 text-right font-normal">
								WPM
							</th>
							<th scope="col" className="px-3 py-2 text-right font-normal">
								Accuracy
							</th>
							<th scope="col" className="px-3 py-2 text-right font-normal">
								Score
							</th>
						</tr>
					</thead>
					<tbody>
						{query.data?.items.map((r) => (
							<tr key={r.id} className="border-t first:border-t-0">
								<td className="whitespace-nowrap px-3 py-2">
									{dateTime(r.race.createdAt)}
								</td>
								<td className="px-3 py-2">
									<Link
										href={`/typing/race/${r.race.id}`}
										className="hover:underline"
									>
										{r.race.name}
									</Link>
									<span className="block text-xs text-muted-foreground">
										{r.race.subMode} words ·{" "}
										{languageInfo(r.race.language).name}
									</span>
								</td>
								<td className="whitespace-nowrap px-3 py-2">
									{r.completionTime === null ? (
										<span className="text-muted-foreground">
											Did not finish
										</span>
									) : (
										<span className="inline-flex items-center gap-1.5">
											{r.isWinner && (
												<Trophy
													className="h-3.5 w-3.5 text-gold"
													aria-label="Winner"
												/>
											)}
											{r.rank} of {r.race.racers}
										</span>
									)}
									<RatingChange
										change={r.ratingChange}
										className="ml-2 text-xs"
									/>
								</td>
								<td className="px-3 py-2 text-right font-mono tabular-nums">
									{Math.round(r.wpm)}
								</td>
								<td className="px-3 py-2 text-right font-mono tabular-nums">
									{Math.round(r.accuracy)}%
								</td>
								<td className="px-3 py-2 text-right font-mono tabular-nums text-muted-foreground">
									{Math.round(r.score)}
								</td>
							</tr>
						))}
						{query.data && !query.data.items.length && (
							<tr>
								<td
									colSpan={6}
									className="px-3 py-10 text-center text-muted-foreground"
								>
									No races yet.
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>
			{query.data && (
				<Pager
					page={page}
					total={query.data.total}
					limit={LIMIT}
					onPage={setPage}
				/>
			)}
		</div>
	);
}

/** Every saved test and race, with filters, sorting and pages. */
export function HistoryView({
	who,
	title,
	backHref,
}: {
	who: Who;
	title: string;
	backHref: string;
}) {
	const search = useSearchParams();
	const router = useRouter();
	const tab = search.get("tab") === "races" ? "races" : "practice";
	const [filters, setFilters] = useState<HistoryFilters>(DEFAULT_FILTERS);
	const set = (update: Partial<HistoryFilters>) =>
		setFilters((f) => ({ ...f, page: 0, ...update }));
	const total = useHistory(who, filters).data?.total;
	return (
		<main className="container flex-grow py-6 md:py-8">
			<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
				<aside className="order-2 space-y-4 lg:order-none lg:sticky lg:top-20 lg:self-start">
					{tab === "practice" ? (
						<PracticeFilters filters={filters} set={set} total={total} />
					) : (
						<Rail title="Races">
							<p className="text-sm text-muted-foreground">
								Every race you lined up for, newest first. Open one to see its
								full results.
							</p>
						</Rail>
					)}
				</aside>
				<div className="order-1 min-w-0 space-y-5 lg:order-none">
					<div>
						<Link
							href={backHref}
							className="text-sm text-muted-foreground hover:text-foreground"
						>
							← Profile
						</Link>
						<h1 className="mt-1 text-2xl font-semibold tracking-tight">
							{title}
						</h1>
					</div>
					<Tabs
						value={tab}
						onValueChange={(next) =>
							router.replace(next === "races" ? "?tab=races" : "?", {
								scroll: false,
							})
						}
						className="space-y-5"
					>
						<TabsList className={tabListClass}>
							<TabsTrigger value="practice" className={tabClass}>
								Practice
							</TabsTrigger>
							<TabsTrigger value="races" className={tabClass}>
								Races
							</TabsTrigger>
						</TabsList>
						<TabsContent value="practice" className="mt-0">
							<PracticeHistory
								who={who}
								linkRows={who === "me"}
								filters={filters}
								set={set}
								setPage={(page) => setFilters((f) => ({ ...f, page }))}
							/>
						</TabsContent>
						<TabsContent value="races" className="mt-0">
							<RaceHistory who={who} />
						</TabsContent>
					</Tabs>
				</div>
			</div>
		</main>
	);
}
