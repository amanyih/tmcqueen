"use client";

import { Check, ChevronDown, Hash, Quote } from "lucide-react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePracticeParams } from "@/hooks/use-practice-params";
import { cn } from "@/lib/utils";
import type { ModeType, SubModeType } from "@/types";
import { type Language, languages, subModesByMode } from "../search-params";

export function describeLength(mode: ModeType, subMode: number) {
	return mode === "time" ? `for ${subMode} seconds` : `${subMode} words`;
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

function Switch({
	on,
	label,
	icon,
	onToggle,
}: {
	on: boolean;
	label: string;
	icon: React.ReactNode;
	onToggle: () => void;
}) {
	return (
		<button
			type="button"
			aria-pressed={on}
			aria-label={label}
			onClick={onToggle}
			className={cn(
				"inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				on
					? "border-primary/40 bg-primary/10 text-primary"
					: "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
			)}
		>
			{on ? <Check className="h-3.5 w-3.5" /> : icon}
			{label}
		</button>
	);
}

/**
 * Test setup as a sentence: "Type for 30 seconds in English", with
 * punctuation and numbers as switches beside it.
 */
export function ControlPanel({ className }: { className?: string }) {
	const [params, setParams] = usePracticeParams();
	const language = languages.find((l) => l.value === params.language);

	return (
		<div
			className={cn(
				"flex flex-wrap items-center justify-between gap-x-6 gap-y-3",
				className,
			)}
		>
			<p className="flex flex-wrap items-center gap-x-1 text-lg text-muted-foreground">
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
						</DropdownMenuRadioGroup>
					</DropdownMenuContent>
				</DropdownMenu>
				<span>in</span>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Token label="Language">{language?.label}</Token>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="start" className="w-40">
						<DropdownMenuRadioGroup
							value={params.language}
							onValueChange={(value) =>
								setParams({ language: value as Language })
							}
						>
							{languages.map((l) => (
								<DropdownMenuRadioItem key={l.value} value={l.value}>
									{l.label}
								</DropdownMenuRadioItem>
							))}
						</DropdownMenuRadioGroup>
					</DropdownMenuContent>
				</DropdownMenu>
			</p>
			<div className="flex items-center gap-2">
				<Switch
					on={params.punctuation}
					label="Punctuation"
					icon={<Quote className="h-3.5 w-3.5" />}
					onToggle={() => setParams({ punctuation: !params.punctuation })}
				/>
				<Switch
					on={params.numbers}
					label="Numbers"
					icon={<Hash className="h-3.5 w-3.5" />}
					onToggle={() => setParams({ numbers: !params.numbers })}
				/>
			</div>
		</div>
	);
}
