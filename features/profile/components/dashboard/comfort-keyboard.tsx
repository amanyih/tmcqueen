"use client";

import { useMemo, useState } from "react";
import { Segmented } from "@/features/shared/components/choice";
import { LAYOUTS } from "@/features/shared/keyboard/layouts";
import { languageInfo } from "@/features/shared/languages";
import { cn } from "@/lib/utils";
import type { KeyRow } from "../../dashboard-types";

type View = "comfort" | "speed" | "accuracy" | "frequency";

export type KeyInfo = {
	key: string;
	attempts: number;
	misses: number;
	accuracy: number;
	ms: number | null;
	wpm: number | null;
};

export const toKeyInfo = (r: KeyRow): KeyInfo => {
	const ms = r.latencyCount ? r.latencySum / r.latencyCount : null;
	return {
		key: r.key.toLowerCase(),
		attempts: r.attempts,
		misses: r.misses,
		accuracy: r.attempts ? 1 - r.misses / r.attempts : 1,
		ms,
		wpm: ms ? 12_000 / ms : null,
	};
};

/** Comfort zones: fast and accurate, getting there, or a key you fight. */
export type Zone = "comfortable" | "shaky" | "avoid" | "unknown";
export function zoneOf(k: KeyInfo | undefined): Zone {
	if (!k || k.attempts < 10) return "unknown";
	const wpm = k.wpm ?? 0;
	if (k.accuracy < 0.9 || wpm < 25) return "avoid";
	if (k.accuracy >= 0.96 && wpm >= 40) return "comfortable";
	return "shaky";
}

const ZONE_LABEL: Record<Zone, string> = {
	comfortable: "Comfortable",
	shaky: "Shaky",
	avoid: "Avoid",
	unknown: "Not enough data",
};
const ZONE_CLASS: Record<Zone, string> = {
	comfortable: "bg-emerald-500/25 border-emerald-500/50",
	shaky: "bg-amber-400/25 border-amber-500/50",
	avoid: "bg-error/30 border-error/60",
	unknown: "bg-transparent border-dashed",
};

/** Merge "A" into "a": the dashboard is about physical keys. */
function mergeRows(rows: KeyRow[]) {
	const out = new Map<string, KeyRow>();
	for (const r of rows) {
		const key = r.key.toLowerCase();
		const cur = out.get(key);
		out.set(
			key,
			cur
				? {
						key,
						attempts: cur.attempts + r.attempts,
						misses: cur.misses + r.misses,
						latencySum: cur.latencySum + r.latencySum,
						latencyCount: cur.latencyCount + r.latencyCount,
					}
				: { ...r, key },
		);
	}
	return out;
}

export function ComfortKeyboard({
	rows,
	language,
}: {
	rows: KeyRow[];
	language: string;
}) {
	const [view, setView] = useState<View>("comfort");
	const [active, setActive] = useState<string | null>(null);
	const info = useMemo(() => {
		const map = new Map<string, KeyInfo>();
		for (const [k, r] of mergeRows(rows)) map.set(k, toKeyInfo(r));
		return map;
	}, [rows]);
	const maxAttempts = Math.max(1, ...[...info.values()].map((k) => k.attempts));
	const layout = languageInfo(language).layout;

	// Non-Latin scripts: the keys actually typed, most used first.
	const board: string[][] = layout
		? LAYOUTS[layout].rows.map((row) => Array.from(row))
		: chunk(
				[...info.values()]
					.filter((k) => /\p{L}/u.test(k.key))
					.sort((a, b) => b.attempts - a.attempts)
					.slice(0, 48)
					.map((k) => k.key),
				12,
			);

	const shade = (k: KeyInfo | undefined) => {
		if (!k || k.attempts === 0)
			return { className: "border-dashed", style: {} };
		if (view === "comfort")
			return { className: ZONE_CLASS[zoneOf(k)], style: {} };
		const t =
			view === "speed"
				? Math.min(1, Math.max(0, ((k.wpm ?? 0) - 15) / 65))
				: view === "accuracy"
					? Math.min(1, (1 - k.accuracy) / 0.15)
					: k.attempts / maxAttempts;
		const color = view === "accuracy" ? "var(--error)" : "var(--primary)";
		return {
			className: "border-transparent",
			style: { background: `hsl(${color} / ${0.08 + t * 0.62})` },
		};
	};

	const current = active ? info.get(active) : undefined;

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<Segmented
					label="Color keys by"
					value={view}
					options={[
						{ value: "comfort", label: "Comfort" },
						{ value: "speed", label: "Speed" },
						{ value: "accuracy", label: "Mistakes" },
						{ value: "frequency", label: "Use" },
					]}
					onChange={setView}
				/>
				<Legend view={view} />
			</div>

			<fieldset
				aria-label="Keyboard"
				className="space-y-1.5"
				lang={languageInfo(language).code}
				onMouseLeave={() => setActive(null)}
			>
				{board.map((row, i) => (
					<div
						key={row.join("")}
						className="flex gap-1.5"
						style={{ paddingLeft: layout ? `${[0, 3, 5, 8][i] ?? 0}%` : 0 }}
					>
						{row.map((key) => {
							const k = info.get(key.toLowerCase());
							const { className, style } = shade(k);
							return (
								<button
									key={key}
									type="button"
									onMouseEnter={() => setActive(key.toLowerCase())}
									onFocus={() => setActive(key.toLowerCase())}
									aria-label={describe(key, k)}
									className={cn(
										"flex aspect-square min-w-0 max-w-12 flex-1 items-center justify-center rounded-lg border font-mono text-sm transition-[transform,box-shadow] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
										className,
										active === key.toLowerCase() && "ring-2 ring-foreground/40",
										!k && "text-subtle",
									)}
									style={style}
								>
									{key}
								</button>
							);
						})}
					</div>
				))}
			</fieldset>

			<p
				className="min-h-[1.25rem] text-sm text-muted-foreground"
				aria-live="polite"
			>
				{current ? (
					<>
						<kbd className="mr-2 rounded border px-1.5 font-mono text-foreground">
							{current.key}
						</kbd>
						{ZONE_LABEL[zoneOf(current)]} · {current.attempts} presses ·{" "}
						{current.misses} missed ({((1 - current.accuracy) * 100).toFixed(1)}
						%)
						{current.ms !== null &&
							` · ${Math.round(current.ms)} ms (${Math.round(current.wpm ?? 0)} wpm)`}
					</>
				) : active ? (
					<>
						<kbd className="mr-2 rounded border px-1.5 font-mono text-foreground">
							{active}
						</kbd>
						Not typed yet in this language.
					</>
				) : (
					"Hover or tab to a key for its numbers."
				)}
			</p>
		</div>
	);
}

function describe(key: string, k: KeyInfo | undefined) {
	if (!k) return `${key}: not typed yet`;
	return `${key}: ${ZONE_LABEL[zoneOf(k)]}, ${k.attempts} presses, ${Math.round((1 - k.accuracy) * 100)}% missed${k.ms ? `, ${Math.round(k.ms)} ms` : ""}`;
}

function Legend({ view }: { view: View }) {
	if (view === "comfort") {
		return (
			<ul className="flex flex-wrap gap-3 text-xs text-muted-foreground">
				{(["comfortable", "shaky", "avoid"] as Zone[]).map((z) => (
					<li key={z} className="inline-flex items-center gap-1.5">
						<span className={cn("h-3 w-3 rounded border", ZONE_CLASS[z])} />
						{ZONE_LABEL[z]}
					</li>
				))}
			</ul>
		);
	}
	const [from, to] =
		view === "speed"
			? ["slow", "fast"]
			: view === "accuracy"
				? ["few misses", "many"]
				: ["rare", "frequent"];
	const color = view === "accuracy" ? "var(--error)" : "var(--primary)";
	return (
		<div className="flex items-center gap-2 text-xs text-muted-foreground">
			{from}
			<span
				className="h-2.5 w-24 rounded-full"
				style={{
					background: `linear-gradient(90deg, hsl(${color} / 0.08), hsl(${color} / 0.7))`,
				}}
			/>
			{to}
		</div>
	);
}

function chunk<T>(items: T[], size: number): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < items.length; i += size)
		out.push(items.slice(i, i + size));
	return out;
}
