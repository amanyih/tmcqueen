import { Crosshair } from "lucide-react";
import Link from "next/link";
import {
	FINGER_LABEL,
	FINGERS,
	type Finger,
	keyMap,
} from "@/features/shared/keyboard/layouts";
import { languageInfo } from "@/features/shared/languages";
import { cn } from "@/lib/utils";
import {
	type Dashboard,
	KIND_NAMES,
	type Weakness,
} from "../../dashboard-types";
import { testLabel } from "../../format";

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

function KeyList({
	title,
	rows,
	lang,
}: {
	title: string;
	rows: Weakness[];
	lang: string;
}) {
	return (
		<div>
			<h3 className="mb-2 text-xs uppercase tracking-wider text-subtle">
				{title}
			</h3>
			{rows.length ? (
				<ul className="space-y-1.5" lang={lang}>
					{rows.map((r) => (
						<li key={r.key} className="flex items-center gap-3 text-sm">
							<kbd className="min-w-9 rounded-md border px-1.5 py-0.5 text-center font-mono">
								{r.key}
							</kbd>
							<span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
								<span
									className="block h-full rounded-full bg-foreground/40"
									style={{ width: `${Math.min(100, (r.score / 3) * 100)}%` }}
								/>
							</span>
							<span className="w-28 shrink-0 text-right font-mono text-xs text-muted-foreground">
								{pct(r.errorRate)} · {r.avgLatency ?? "–"} ms
							</span>
						</li>
					))}
				</ul>
			) : (
				<p className="text-sm text-muted-foreground">Not enough typing yet.</p>
			)}
		</div>
	);
}

/** Your weakest and strongest keys and letter pairs, with a drill. */
export function WeakStrong({
	data,
	canDrill,
}: {
	data: Dashboard;
	canDrill: boolean;
}) {
	const keys = data.keys.weakness.filter(
		(k) => /^\p{L}$/u.test(k.key) && k.attempts >= 10,
	);
	const weak = keys.filter((k) => k.score > 1.05).slice(0, 6);
	const strong = [...keys]
		.reverse()
		.filter((k) => k.score < 1)
		.slice(0, 6);
	const pairs = data.keys.bigrams.filter((b) => /^\p{L}{2}$/u.test(b.key));
	const weakPairs = pairs.filter((b) => b.score > 1.05).slice(0, 6);
	const lang = languageInfo(data.keys.language).code;
	const drill = weak
		.slice(0, 5)
		.map((k) => k.key)
		.join("");
	return (
		<div className="space-y-5">
			<div className="grid gap-6 md:grid-cols-3">
				<KeyList title="Weakest keys" rows={weak} lang={lang} />
				<KeyList title="Weakest letter pairs" rows={weakPairs} lang={lang} />
				<KeyList title="Strongest keys" rows={strong} lang={lang} />
			</div>
			<div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground">
				<span>
					Bars: how much harder than your typical key (missed % · avg time).
				</span>
				{canDrill && drill && (
					<Link
						href={`/typing/practice?kind=drill&drill=keys&keys=${encodeURIComponent(drill)}&language=${data.keys.language}`}
						className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
					>
						<Crosshair className="h-4 w-4" />
						Drill {drill}
					</Link>
				)}
			</div>
		</div>
	);
}

/** Speed and misses per finger, from the key totals and the layout. */
export function Fingers({ data }: { data: Dashboard }) {
	const layout = languageInfo(data.keys.language).layout;
	if (!layout) {
		return (
			<p className="text-sm text-muted-foreground">
				Finger stats need a Latin-script keyboard layout.
			</p>
		);
	}
	const map = keyMap(layout);
	const sums = new Map<
		Finger,
		{ attempts: number; misses: number; ms: number; n: number }
	>();
	for (const row of data.keys.rows) {
		const pos = map.get(row.key.toLowerCase());
		if (!pos) continue;
		const s = sums.get(pos.finger) ?? { attempts: 0, misses: 0, ms: 0, n: 0 };
		s.attempts += row.attempts;
		s.misses += row.misses;
		s.ms += row.latencySum;
		s.n += row.latencyCount;
		sums.set(pos.finger, s);
	}
	const rows = FINGERS.map((f) => {
		const s = sums.get(f);
		return {
			finger: f,
			attempts: s?.attempts ?? 0,
			miss: s?.attempts ? s.misses / s.attempts : 0,
			ms: s?.n ? s.ms / s.n : null,
		};
	});
	const slowest = Math.max(1, ...rows.map((r) => r.ms ?? 0));
	const left = rows
		.filter((r) => r.finger.startsWith("L"))
		.reduce((n, r) => n + r.attempts, 0);
	const right = rows
		.filter((r) => r.finger.startsWith("R"))
		.reduce((n, r) => n + r.attempts, 0);
	const total = left + right || 1;
	return (
		<div className="space-y-4">
			<ul className="space-y-1.5" aria-label="Average time per key, by finger">
				{rows.map((r) => (
					<li key={r.finger} className="flex items-center gap-3 text-xs">
						<span className="w-16 shrink-0 text-muted-foreground">
							{FINGER_LABEL[r.finger]}
						</span>
						<span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
							<span
								className={cn(
									"block h-full rounded-full",
									r.miss > 0.08 ? "bg-error" : "bg-primary",
								)}
								style={{ width: `${((r.ms ?? 0) / slowest) * 100}%` }}
							/>
						</span>
						<span className="w-24 shrink-0 text-right font-mono text-muted-foreground">
							{r.ms ? `${Math.round(r.ms)} ms` : "–"} · {pct(r.miss)}
						</span>
					</li>
				))}
			</ul>
			<div>
				<div className="mb-1 flex justify-between text-xs text-muted-foreground">
					<span>Left hand {Math.round((left / total) * 100)}%</span>
					<span>Right hand {Math.round((right / total) * 100)}%</span>
				</div>
				<div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
					<span
						className="bg-primary"
						style={{ width: `${(left / total) * 100}%` }}
					/>
					<span className="flex-1 bg-foreground/30" />
				</div>
			</div>
			<p className="text-xs text-muted-foreground">
				Red bars: the finger misses more than 8% of its keys.
			</p>
		</div>
	);
}

function Table({
	caption,
	head,
	rows,
}: {
	caption: string;
	head: string[];
	rows: (string | number)[][];
}) {
	return (
		<table className="w-full self-start text-sm">
			<caption className="mb-2 text-left text-xs uppercase tracking-wider text-subtle">
				{caption}
			</caption>
			<thead>
				<tr className="text-left text-xs text-muted-foreground">
					{head.map((h, i) => (
						<th
							key={h}
							scope="col"
							className={cn("pb-1.5 font-normal", i > 0 && "text-right")}
						>
							{h}
						</th>
					))}
				</tr>
			</thead>
			<tbody>
				{rows.length ? (
					rows.map((r) => (
						<tr key={String(r[0])} className="border-t">
							{r.map((c, i) => (
								<td
									key={i}
									className={cn(
										"py-1.5",
										i > 0 && "text-right font-mono tabular-nums",
									)}
								>
									{c}
								</td>
							))}
						</tr>
					))
				) : (
					<tr>
						<td colSpan={head.length} className="py-2 text-muted-foreground">
							Nothing in this range.
						</td>
					</tr>
				)}
			</tbody>
		</table>
	);
}

const r0 = (n: number | null) => (n === null ? "–" : Math.round(n));

export function Breakdowns({ data }: { data: Dashboard }) {
	const b = data.breakdowns;
	return (
		<div className="grid gap-6 lg:grid-cols-2">
			<Table
				caption="By language"
				head={["Language", "Tests", "Avg", "Best", "Acc"]}
				rows={b.byLanguage.map((l) => [
					languageInfo(l.language).name,
					l.tests,
					r0(l.avgWpm),
					r0(l.bestWpm),
					`${r0(l.accuracy)}%`,
				])}
			/>
			<Table
				caption="By test"
				head={["Test", "Tests", "Avg", "Best", "Acc"]}
				rows={b.byTest.map((t) => [
					testLabel(t.mode, t.submode),
					t.tests,
					r0(t.avgWpm),
					r0(t.bestWpm),
					`${r0(t.accuracy)}%`,
				])}
			/>
			<Table
				caption="By practice"
				head={["Practice", "Tests", "Avg", "Acc"]}
				rows={b.byKind.map((k) => [
					KIND_NAMES[k.kind] ?? k.kind,
					k.tests,
					r0(k.avgWpm),
					`${r0(k.accuracy)}%`,
				])}
			/>
			<Table
				caption="Punctuation & numbers"
				head={["Extras", "Tests", "Avg", "Acc"]}
				rows={b.byExtras.map((e) => [
					e.punctuation && e.numbers
						? "Both"
						: e.punctuation
							? "Punctuation"
							: e.numbers
								? "Numbers"
								: "Plain words",
					e.tests,
					r0(e.avgWpm),
					`${r0(e.accuracy)}%`,
				])}
			/>
		</div>
	);
}

export function RaceSummary({
	data,
	racesHref,
}: {
	data: Dashboard;
	racesHref: string;
}) {
	const r = data.races;
	const rating = r.rating;
	const tiles: [string, string | number][] = [
		[
			"rating",
			rating ? `${rating.rating}${rating.provisional ? "?" : ""}` : "–",
		],
		["races", r.entered],
		["wins", r.wins],
		[
			"win rate",
			r.finished ? `${Math.round((r.wins / r.finished) * 100)}%` : "–",
		],
		["podiums", r.podiums],
		["avg place", r.avgRank === null ? "–" : r.avgRank.toFixed(1)],
		["best wpm", r0(r.bestWpm)],
		["best score", r0(r.bestScore)],
	];
	return (
		<div className="space-y-4">
			<dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
				{tiles.map(([label, value]) => (
					<div key={label}>
						<dt className="text-[11px] uppercase tracking-wider text-subtle">
							{label}
						</dt>
						<dd className="font-mono text-xl tabular-nums">{value}</dd>
					</div>
				))}
			</dl>
			{rating && (
				<p className="text-xs text-muted-foreground" data-testid="rating-note">
					{rating.placed && rating.rank
						? `#${rating.rank} on the race rating board · peak ${rating.peak}`
						: `${rating.racesToPlace} more rated ${rating.racesToPlace === 1 ? "race" : "races"} to appear on the rating board`}
					{rating.provisional && " · still settling (?)"}
				</p>
			)}
			{r.entered > 0 && racesHref && (
				<Link
					href={racesHref}
					className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
				>
					Race history →
				</Link>
			)}
		</div>
	);
}
