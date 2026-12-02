"use client";

import { ChevronDown, Hash, Quote, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChipSwitch } from "@/features/shared/components/choice";
import { LanguageSelect } from "@/features/shared/components/language-select";
import { languageInfo } from "@/features/shared/languages";
import { usePracticeParams } from "@/hooks/use-practice-params";
import { cn } from "@/lib/utils";
import type { ModeType, SubModeType } from "@/types";
import { DRILLS, type DrillKind } from "../engine/drills";
import {
	formatLength,
	languages,
	PASSAGE_LENGTHS,
	type PassageLength,
	subModesByMode,
	usesLength,
} from "../search-params";

const PASSAGE_HINT: Record<PassageLength, string> = {
	short: "12–30 words",
	medium: "30–70 words",
	long: "70–160 words",
};

import { CustomLengthDialog } from "./custom-length-dialog";
import { CustomTextDialog } from "./custom-text-dialog";

export function describeLength(mode: ModeType, subMode: number) {
	return mode === "time"
		? `for ${formatLength(mode, subMode)}`
		: formatLength(mode, subMode);
}

/** An inline, underlined choice inside the setup sentence. */
function Token({
	label,
	children,
	...props
}: React.ComponentProps<"button"> & { label: string }) {
	return (
		<button
			type="button"
			aria-label={label}
			className="group inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium text-foreground underline decoration-primary/50 decoration-2 underline-offset-[6px] transition-colors hover:bg-accent hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent"
			{...props}
		>
			{children}
			<ChevronDown className="h-3.5 w-3.5 text-subtle transition-transform group-data-[state=open]:rotate-180" />
		</button>
	);
}

/**
 * Test setup as a sentence: "Type for 30 seconds in English", with
 * punctuation and numbers as switches beside it.
 */
export function ControlPanel({ className }: { className?: string }) {
	const [params, setParams] = usePracticeParams();
	const [custom, setCustom] = useState(false);
	const isPreset = subModesByMode[params.mode].includes(params.subMode);
	const language = languages.find((l) => l.value === params.language);
	const drill = DRILLS.find((d) => d.id === params.drill);
	const hasLayout = !!languageInfo(params.language).layout;
	const lengthKind = usesLength(params.kind);

	return (
		<div
			data-tour="test-setup"
			className={cn(
				"flex flex-wrap items-center justify-between gap-x-6 gap-y-3",
				className,
			)}
		>
			<p className="flex flex-wrap items-center gap-x-1 text-lg text-muted-foreground">
				{params.kind === "drill" ? (
					<>
						<span>Drill</span>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Token label="Drill">{drill?.label.toLowerCase()}</Token>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="start" className="w-56">
								<DropdownMenuRadioGroup
									value={params.drill}
									onValueChange={(value) =>
										setParams({ drill: value as DrillKind })
									}
								>
									{DRILLS.filter((d) => hasLayout || !d.needsLayout).map(
										(d) => (
											<DropdownMenuRadioItem key={d.id} value={d.id}>
												{d.label}
											</DropdownMenuRadioItem>
										),
									)}
								</DropdownMenuRadioGroup>
							</DropdownMenuContent>
						</DropdownMenu>
					</>
				) : params.kind === "lesson" ? (
					<span>Lessons</span>
				) : params.kind === "daily" ? (
					<span>Today&apos;s daily challenge</span>
				) : params.kind === "custom" ? (
					<span className="flex items-center gap-3">
						Type your own text <CustomTextDialog />
					</span>
				) : params.kind === "text" ? (
					<>
						<span>Type a</span>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Token label="Passage length">{params.passage}</Token>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="start" className="w-48">
								<DropdownMenuRadioGroup
									value={params.passage}
									onValueChange={(value) =>
										setParams({ passage: value as PassageLength })
									}
								>
									{PASSAGE_LENGTHS.map((p) => (
										<DropdownMenuRadioItem key={p} value={p}>
											{p}
											<span className="ml-auto pl-3 text-xs text-muted-foreground">
												{PASSAGE_HINT[p]}
											</span>
										</DropdownMenuRadioItem>
									))}
								</DropdownMenuRadioGroup>
							</DropdownMenuContent>
						</DropdownMenu>
						<span>passage</span>
					</>
				) : (
					<>
						<span>Type</span>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Token label="Test length">
									{describeLength(params.mode, params.subMode)}
								</Token>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="start" className="w-48">
								<DropdownMenuRadioGroup
									value={`${params.mode}:${params.subMode}`}
									onValueChange={(value) => {
										const [mode, sub] = value.split(":");
										setParams({
											mode: mode as ModeType,
											subMode: Number(sub) as SubModeType,
										});
									}}
								>
									<DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
										Against the clock
									</DropdownMenuLabel>
									{subModesByMode.time.map((s) => (
										<DropdownMenuRadioItem key={`t${s}`} value={`time:${s}`}>
											{s} seconds
										</DropdownMenuRadioItem>
									))}
									<DropdownMenuSeparator />
									<DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
										Fixed distance
									</DropdownMenuLabel>
									{subModesByMode.words.map((s) => (
										<DropdownMenuRadioItem key={`w${s}`} value={`words:${s}`}>
											{s} words
										</DropdownMenuRadioItem>
									))}
									{!isPreset && (
										<>
											<DropdownMenuSeparator />
											<DropdownMenuRadioItem
												value={`${params.mode}:${params.subMode}`}
											>
												{formatLength(params.mode, params.subMode)}
											</DropdownMenuRadioItem>
										</>
									)}
								</DropdownMenuRadioGroup>
								<DropdownMenuSeparator />
								<DropdownMenuItem onSelect={() => setCustom(true)}>
									<SlidersHorizontal className="mr-2 h-4 w-4" />
									Custom length…
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</>
				)}
				<span>in</span>
				<LanguageSelect
					value={params.language}
					onChange={(language) => setParams({ language })}
				>
					<Token label="Language">{language?.label}</Token>
				</LanguageSelect>
			</p>
			<div className={cn("flex items-center gap-2", !lengthKind && "hidden")}>
				<ChipSwitch
					on={params.punctuation}
					label="Punctuation"
					icon={<Quote className="h-3.5 w-3.5" />}
					onToggle={() => setParams({ punctuation: !params.punctuation })}
				/>
				<ChipSwitch
					on={params.numbers}
					label="Numbers"
					icon={<Hash className="h-3.5 w-3.5" />}
					onToggle={() => setParams({ numbers: !params.numbers })}
				/>
			</div>
			<CustomLengthDialog
				open={custom}
				onOpenChange={setCustom}
				mode={params.mode}
				value={params.subMode}
				onSave={(mode, subMode) => setParams({ mode, subMode })}
			/>
		</div>
	);
}
