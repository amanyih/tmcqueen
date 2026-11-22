"use client";

import { Globe, Hash, Lock, Quote } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { ChipSwitch, Segmented } from "@/features/shared/components/choice";
import { LanguageButton } from "@/features/shared/components/language-button";
import { LanguageSelect } from "@/features/shared/components/language-select";
import { patch } from "@/lib/api-client";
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
	>
>;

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
			className="space-y-4 rounded-xl border p-5"
			aria-label="Race setup"
		>
			<div className="flex items-baseline justify-between">
				<h2 className="text-sm font-semibold">Race setup</h2>
				<span className="text-xs text-subtle">
					{editable ? "Changes apply for everyone" : "Set by the host"}
				</span>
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
