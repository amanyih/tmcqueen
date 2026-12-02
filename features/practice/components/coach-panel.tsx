"use client";

import { BookOpen, Check, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { LAYOUTS } from "@/features/shared/keyboard/layouts";
import { languageInfo } from "@/features/shared/languages";
import { cn } from "@/lib/utils";
import { DRILLS } from "../engine/drills";
import {
	comfort,
	isComfortable,
	type LessonState,
	MIN_PRESSES,
	TARGET_ACCURACY,
	TARGET_WPM,
} from "../engine/lessons";
import { beta, type SmartModel } from "../engine/smart-words";
import type { RoundInfo } from "../lib/build-round";
import { cleanKeys, type PracticeParams } from "../search-params";
import { DailyCoach } from "./daily-coach";

function Card({
	title,
	children,
	className,
}: {
	title: string;
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<section
			aria-label={title}
			className={cn("rounded-xl border p-4", className)}
		>
			<h2 className="mb-3 text-xs uppercase tracking-wider text-subtle">
				{title}
			</h2>
			{children}
		</section>
	);
}

const Chip = ({
	children,
	tone,
}: {
	children: React.ReactNode;
	tone?: "hot";
}) => (
	<kbd
		className={cn(
			"inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 font-mono text-sm",
			tone === "hot" && "border-primary/40 bg-primary/10 text-foreground",
		)}
	>
		{children}
	</kbd>
);

/** The keyboard, shaded by how much each key slows you down or trips you up. */
export function WeaknessBoard({
	model,
	language,
}: {
	model: SmartModel;
	language: string;
}) {
	const layout = languageInfo(language).layout;
	const shade = (key: string) => {
		const w = model.keys.get(key);
		if (w === undefined) return { opacity: 0, w };
		return { opacity: Math.max(0, Math.min(1, (w - 1) / 1.5)), w };
	};
	if (!layout) {
		const worst = [...model.keys.entries()]
			.sort((a, b) => b[1] - a[1])
			.slice(0, 12);
		return worst.length ? (
			<div
				className="flex flex-wrap gap-1.5"
				lang={languageInfo(language).code}
			>
				{worst.map(([k, w]) => (
					<Chip key={k} tone={w > 1.1 ? "hot" : undefined}>
						{k}
					</Chip>
				))}
			</div>
		) : null;
	}
	return (
		<div className="space-y-1" aria-hidden="true">
			{LAYOUTS[layout].rows.slice(1).map((row, i) => (
				<div
					key={row}
					className="flex gap-1"
					style={{ paddingLeft: `${i * 4}%` }}
				>
					{Array.from(row)
						.filter((c) => /\p{L}/u.test(c))
						.map((key) => {
							const { opacity, w } = shade(key);
							return (
								<span
									key={key}
									title={
										w === undefined
											? `${key}: no data yet`
											: `${key}: ${w.toFixed(1)}× your typical key`
									}
									className="relative flex aspect-square min-w-0 max-w-8 flex-1 items-center justify-center overflow-hidden rounded-md border font-mono text-xs"
								>
									<span
										className="absolute inset-0 bg-error"
										style={{ opacity: opacity * 0.55 }}
									/>
									<span className="relative">{key}</span>
								</span>
							);
						})}
				</div>
			))}
		</div>
	);
}

function SmartCoach({
	info,
	model,
	language,
}: {
	info: RoundInfo;
	model: SmartModel;
	language: string;
}) {
	const learning = beta(model.keystrokes) < 2.5;
	const focus = info.focus;
	return (
		<Card title="This round">
			{focus && (focus.keys.length || focus.bigrams.length) ? (
				<>
					<p className="text-sm text-muted-foreground">
						Words lean toward your weakest spots:
					</p>
					<div
						className="mt-2 flex flex-wrap gap-1.5"
						lang={languageInfo(language).code}
					>
						{focus.keys.map((k) => (
							<Chip key={k} tone="hot">
								{k}
							</Chip>
						))}
						{focus.bigrams.map((b) => (
							<Chip key={b}>{b}</Chip>
						))}
					</div>
				</>
			) : (
				<p className="text-sm text-muted-foreground">
					Real, common words. As you type, adaptive mode learns which keys slow
					you down and works them into the next rounds.
				</p>
			)}
			{learning && (
				<div className="mt-4">
					<div className="flex justify-between text-xs text-muted-foreground">
						<span>Learning your keys</span>
						<span className="font-mono">
							{Math.min(500, model.keystrokes)}/500
						</span>
					</div>
					<div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
						<div
							className="h-full rounded-full bg-primary transition-[width] duration-700"
							style={{ width: `${Math.min(100, model.keystrokes / 5)}%` }}
						/>
					</div>
				</div>
			)}
			{model.keys.size > 0 && (
				<div className="mt-4">
					<WeaknessBoard model={model} language={language} />
				</div>
			)}
		</Card>
	);
}

function KeysInput({
	value,
	onChange,
}: {
	value: string;
	onChange: (keys: string) => void;
}) {
	const [draft, setDraft] = useState(value);
	useEffect(() => setDraft(value), [value]);
	return (
		<Input
			aria-label="Keys to drill"
			placeholder="Type letters, e.g. qzx"
			value={draft}
			className="mt-3 h-9 font-mono"
			onChange={(e) => setDraft(cleanKeys(e.target.value))}
			onBlur={() => draft !== value && onChange(draft)}
			onKeyDown={(e) => {
				if (e.key === "Enter") e.currentTarget.blur();
			}}
		/>
	);
}

function DrillCoach({
	params,
	info,
	onParams,
}: {
	params: PracticeParams;
	info: RoundInfo;
	onParams: (update: Partial<PracticeParams>) => void;
}) {
	const hasLayout = !!languageInfo(params.language).layout;
	return (
		<Card title="Drills">
			<ul className="space-y-0.5">
				{DRILLS.filter((d) => hasLayout || !d.needsLayout).map((d) => (
					<li key={d.id}>
						<button
							type="button"
							onClick={() => onParams({ drill: d.id })}
							aria-pressed={params.drill === d.id}
							className={cn(
								"flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors",
								params.drill === d.id
									? "bg-primary/10 text-foreground"
									: "text-muted-foreground hover:bg-accent hover:text-foreground",
							)}
						>
							<span>
								<span className="block font-medium">{d.label}</span>
								<span className="block text-xs text-muted-foreground">
									{d.hint}
								</span>
							</span>
							{params.drill === d.id && (
								<Check className="h-4 w-4 shrink-0 text-primary" />
							)}
						</button>
					</li>
				))}
			</ul>
			{params.drill === "keys" && (
				<KeysInput
					value={params.keys}
					onChange={(keys) => onParams({ keys })}
				/>
			)}
			{info.drillKeys?.length ? (
				<div className="mt-3 flex flex-wrap gap-1.5">
					{info.drillKeys.map((k) => (
						<Chip key={k} tone="hot">
							{k}
						</Chip>
					))}
				</div>
			) : null}
		</Card>
	);
}

function LessonCoach({
	info,
	lesson,
	language,
}: {
	info: RoundInfo;
	lesson: LessonState;
	language: string;
}) {
	const letters = info.lesson?.letters ?? [];
	const ready = letters.filter((l) => isComfortable(lesson.keys[l])).length;
	return (
		<Card title="Lesson">
			<p className="text-sm text-muted-foreground">
				<span className="font-mono text-foreground">{letters.length}</span>{" "}
				letters unlocked · {ready} comfortable
			</p>
			<ul
				className="mt-3 grid grid-cols-5 gap-1.5"
				lang={languageInfo(language).code}
			>
				{letters.map((l) => {
					const value = comfort(lesson.keys[l]);
					return (
						<li
							key={l}
							title={
								lesson.keys[l]
									? `${l}: ${Math.round(lesson.keys[l][0])} wpm · ${Math.round(lesson.keys[l][1] * 100)}% · ${lesson.keys[l][2]} presses`
									: `${l}: not typed yet`
							}
							className={cn(
								"relative flex h-10 flex-col items-center justify-center overflow-hidden rounded-md border font-mono text-sm",
								l === info.lesson?.newest && "border-primary/60",
							)}
						>
							{l}
							<span className="absolute inset-x-1 bottom-1 h-1 overflow-hidden rounded-full bg-muted">
								<span
									className={cn(
										"block h-full rounded-full",
										value >= 1 ? "bg-emerald-500" : "bg-primary",
									)}
									style={{ width: `${value * 100}%` }}
								/>
							</span>
						</li>
					);
				})}
				{info.lesson?.next && (
					<li
						title="Unlocks when every letter above is comfortable"
						className="flex h-10 items-center justify-center gap-1 rounded-md border border-dashed font-mono text-sm text-subtle"
					>
						<Lock className="h-3 w-3" />
						{info.lesson.next}
					</li>
				)}
			</ul>
			<p className="mt-3 text-xs text-muted-foreground">
				Each letter needs {TARGET_WPM} wpm, {Math.round(TARGET_ACCURACY * 100)}%
				accuracy and {MIN_PRESSES} presses. Then the next one unlocks.
			</p>
		</Card>
	);
}

/** Live coaching beside the text: what this round is for and how you're doing. */
export function CoachPanel({
	params,
	info,
	model,
	lesson,
	onParams,
}: {
	params: PracticeParams;
	info: RoundInfo;
	model: SmartModel;
	lesson: LessonState;
	onParams: (update: Partial<PracticeParams>) => void;
}) {
	return (
		<div className="space-y-4">
			{params.kind === "adaptive" && (
				<SmartCoach info={info} model={model} language={params.language} />
			)}
			{params.kind === "drill" && (
				<DrillCoach params={params} info={info} onParams={onParams} />
			)}
			{params.kind === "lesson" && (
				<LessonCoach info={info} lesson={lesson} language={params.language} />
			)}
			{params.kind === "daily" && <DailyCoach language={params.language} />}
			{params.kind === "text" && info.passage && (
				<Card title="Passage">
					<p className="flex items-start gap-2 text-sm">
						<BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
						<span>
							<span className="font-medium">{info.passage.title}</span>
							<span className="block text-muted-foreground">
								{info.passage.author}
							</span>
						</span>
					</p>
					<p className="mt-3 text-xs text-muted-foreground">
						Public domain, via Project Gutenberg. Capitals and punctuation
						count.
					</p>
				</Card>
			)}
			{params.kind === "free" && (
				<Card title="Typing test">
					<p className="text-sm text-muted-foreground">
						Common words at random. Typing tests and adaptive tests count toward
						your personal bests and the leaderboard.
					</p>
				</Card>
			)}
			{info.note && (
				<p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
					{info.note}
				</p>
			)}
		</div>
	);
}
