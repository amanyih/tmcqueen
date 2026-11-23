"use client";

import { Globe, Hash, Lock, Quote } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { ChipSwitch, Segmented } from "@/features/shared/components/choice";
import { LanguageButton } from "@/features/shared/components/language-button";
import { LanguageSelect } from "@/features/shared/components/language-select";
import { patch } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { RACE_TEMPLATES, RULE_ORDER, WIN_RULES } from "../rules";
import type { RaceState } from "../types";

type Settings = Partial<
	Pick<
		RaceState,
		| "name"
		| "subMode"
		| "language"
		| "hasPunctuation"
		| "hasNumbers"
		| "isPublic"
		| "winRule"
		| "minAccuracy"
	>
> & { template?: string | null };

function Row({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-2">
			<span className="text-sm text-muted-foreground">{label}</span>
			{children}
		</div>
	);
}

/**
 * The lobby's race settings. The host edits them in place (each change is
 * saved and every racer sees it); everyone else sees them read-only.
 */
export function RaceSetup({
	race,
	editable,
}: {
	race: RaceState;
	editable: boolean;
}) {
	const [name, setName] = useState(race.name);
	const [saving, setSaving] = useState(false);
	const preset = [25, 50, 100].includes(race.subMode);
	const [words, setWords] = useState(preset ? "" : String(race.subMode));
	useEffect(() => setName(race.name), [race.name]);
	useEffect(
		() => setWords(preset ? "" : String(race.subMode)),
		[preset, race.subMode],
	);

	const commitWords = () => {
		const n = Number(words);
		if (!words || n === race.subMode) return;
		if (!Number.isInteger(n) || n < 10 || n > 300) {
			toast.error("Races are 10–300 words");
			setWords(preset ? "" : String(race.subMode));
			return;
		}
		void save({ subMode: n });
	};

	const save = async (settings: Settings) => {
		setSaving(true);
		try {
			await patch(`/race/${race.id}`, settings);
		} catch (error) {
			toast.error("Could not update the race", {
				description: error instanceof Error ? error.message : undefined,
			});
			setName(race.name);
		} finally {
			setSaving(false);
		}
	};

	const commitName = () => {
		const next = name.trim();
		if (!next) setName(race.name);
		else if (next !== race.name) void save({ name: next });
	};

	const disabled = !editable || saving;

	return (
		<section
			id="race-setup"
			className="scroll-mt-24 space-y-4 rounded-2xl border bg-card p-5"
			aria-label="Race setup"
		>
			<div className="flex items-baseline justify-between">
				<h2 className="text-sm font-semibold">Race setup</h2>
				<span className="text-xs text-subtle">
					{editable ? "Changes apply for everyone" : "Set by the host"}
				</span>
			</div>
			<div className="space-y-2">
				<span className="text-sm text-muted-foreground">Template</span>
				<fieldset
					className="grid grid-cols-1 gap-2 sm:grid-cols-2"
					aria-label="Race template"
				>
					{RACE_TEMPLATES.map((t) => {
						const Icon = WIN_RULES[t.winRule].icon;
						const active = race.template === t.id;
						return (
							<button
								key={t.id}
								type="button"
								disabled={disabled}
								aria-pressed={active}
								onClick={() => save({ template: t.id })}
								className={cn(
									"flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed",
									active
										? "border-primary/50 bg-primary/[0.07]"
										: "hover:bg-accent disabled:opacity-60",
								)}
							>
								<span
									className={cn(
										"flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
										active ? "bg-primary text-primary-foreground" : "bg-muted",
									)}
								>
									<Icon className="h-3.5 w-3.5" />
								</span>
								<span className="min-w-0">
									<span className="block text-sm font-medium">{t.name}</span>
									<span className="block truncate text-xs text-muted-foreground">
										{t.subMode} words · {WIN_RULES[t.winRule].label}
									</span>
								</span>
							</button>
						);
					})}
				</fieldset>
				{!race.template && (
					<p className="text-xs text-muted-foreground">
						Custom: settings changed by hand.
					</p>
				)}
			</div>
			<div className="space-y-1.5">
				<label htmlFor="race-name" className="text-sm text-muted-foreground">
					Race name
				</label>
				<Input
					id="race-name"
					value={name}
					maxLength={60}
					disabled={!editable}
					onChange={(e) => setName(e.target.value)}
					onBlur={commitName}
					onKeyDown={(e) => {
						if (e.key === "Enter") e.currentTarget.blur();
					}}
				/>
			</div>
			<Row label="Length">
				<div className="flex items-center gap-2">
					<Segmented
						label="Race length"
						value={race.subMode}
						disabled={disabled}
						options={[25, 50, 100].map((n) => ({
							value: n,
							label: `${n} words`,
						}))}
						onChange={(subMode) => save({ subMode })}
					/>
					<Input
						aria-label="Custom word count"
						type="number"
						min={10}
						max={300}
						placeholder="Custom"
						disabled={disabled}
						className="h-8 w-20"
						value={words}
						onChange={(e) => setWords(e.target.value)}
						onBlur={commitWords}
						onKeyDown={(e) => {
							if (e.key === "Enter") e.currentTarget.blur();
						}}
					/>
				</div>
			</Row>
			<Row label="Language">
				{disabled ? (
					<LanguageButton
						language={race.language}
						label="Race language"
						disabled
					/>
				) : (
					<LanguageSelect
						value={race.language}
						onChange={(language) => save({ language })}
						align="end"
					>
						<LanguageButton language={race.language} label="Race language" />
					</LanguageSelect>
				)}
			</Row>
			<Row label="Winner">
				<Segmented
					label="Win rule"
					value={race.winRule}
					disabled={disabled}
					options={RULE_ORDER.map((r) => ({
						value: r,
						label: WIN_RULES[r].short,
					}))}
					onChange={(winRule) => save({ winRule })}
				/>
			</Row>
			{race.winRule === "FIRST_PAST_POST" && (
				<Row label="Minimum accuracy">
					<Segmented
						label="Minimum accuracy"
						value={race.minAccuracy}
						disabled={disabled}
						options={[85, 90, 95, 98].map((n) => ({
							value: n,
							label: `${n}%`,
						}))}
						onChange={(minAccuracy) => save({ minAccuracy })}
					/>
				</Row>
			)}
			<p className="text-xs text-muted-foreground">
				{WIN_RULES[race.winRule].explain}
			</p>
			<div className="flex flex-wrap gap-2 pt-1">
				<ChipSwitch
					label="Punctuation"
					icon={<Quote className="h-3.5 w-3.5" />}
					on={race.hasPunctuation}
					disabled={disabled}
					onToggle={() => save({ hasPunctuation: !race.hasPunctuation })}
				/>
				<ChipSwitch
					label="Numbers"
					icon={<Hash className="h-3.5 w-3.5" />}
					on={race.hasNumbers}
					disabled={disabled}
					onToggle={() => save({ hasNumbers: !race.hasNumbers })}
				/>
				<ChipSwitch
					label={race.isPublic ? "Public" : "Invite only"}
					icon={
						race.isPublic ? (
							<Globe className="h-3.5 w-3.5" />
						) : (
							<Lock className="h-3.5 w-3.5" />
						)
					}
					on={race.isPublic}
					disabled={disabled}
					onToggle={() => save({ isPublic: !race.isPublic })}
				/>
			</div>
		</section>
	);
}
