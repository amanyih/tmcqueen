"use client";

import { format, startOfDay, subDays } from "date-fns";
import { CalendarDays } from "lucide-react";
import { type ReactNode, useState } from "react";
import type { DateRange } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** A titled side-rail card (filters, summaries). */
export function Rail({
	title,
	children,
	className,
	action,
}: {
	title: string;
	children: ReactNode;
	className?: string;
	action?: ReactNode;
}) {
	return (
		<section
			aria-label={title}
			className={cn("rounded-2xl border bg-card p-4", className)}
		>
			<div className="mb-3 flex items-baseline justify-between gap-2">
				<h2 className="text-xs uppercase tracking-wider text-subtle">
					{title}
				</h2>
				{action}
			</div>
			{children}
		</section>
	);
}

/** A toggle chip; pressed chips get the accent ring. */
export function FilterChip({
	active,
	onClick,
	children,
	className,
}: {
	active: boolean;
	onClick: () => void;
	children: ReactNode;
	className?: string;
}) {
	return (
		<button
			type="button"
			aria-pressed={active}
			onClick={onClick}
			className={cn(
				"rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				active
					? "bg-primary/10 text-foreground ring-1 ring-primary/40"
					: "bg-muted text-muted-foreground hover:text-foreground",
				className,
			)}
		>
			{children}
		</button>
	);
}

/** A labelled group of chips; picking the active chip again clears it. */
export function ChipGroup<T extends string | number>({
	label,
	value,
	options,
	onChange,
	allLabel,
}: {
	label: string;
	value: T | undefined;
	options: { value: T; label: string }[];
	onChange: (value: T | undefined) => void;
	/** Adds an "All" chip that clears the filter. */
	allLabel?: string;
}) {
	return (
		<fieldset className="space-y-1.5">
			<legend className="mb-1.5 text-sm text-muted-foreground">{label}</legend>
			<div className="flex flex-wrap gap-1.5">
				{allLabel && (
					<FilterChip
						active={value === undefined}
						onClick={() => onChange(undefined)}
					>
						{allLabel}
					</FilterChip>
				)}
				{options.map((o) => (
					<FilterChip
						key={String(o.value)}
						active={value === o.value}
						onClick={() => onChange(value === o.value ? undefined : o.value)}
					>
						{o.label}
					</FilterChip>
				))}
			</div>
		</fieldset>
	);
}

const PRESETS = [
	{ id: "7", label: "7 days", days: 7 },
	{ id: "30", label: "30 days", days: 30 },
	{ id: "90", label: "90 days", days: 90 },
	{ id: "365", label: "1 year", days: 365 },
] as const;

type Preset = (typeof PRESETS)[number]["id"] | "all" | "custom";

export type DateFilter = { from?: string; to?: string };

const endOfDayIso = (d: Date) => {
	const end = new Date(d);
	end.setHours(23, 59, 59, 999);
	return end.toISOString();
};

/**
 * Date range as preset chips (7 days … all time) plus a Custom chip that
 * opens a two-month calendar. Values are ISO strings (start / end of day).
 */
export function DateRangeFilter({
	value,
	onChange,
}: {
	value: DateFilter;
	onChange: (value: DateFilter) => void;
}) {
	const [preset, setPreset] = useState<Preset>(
		value.from || value.to ? "custom" : "all",
	);
	const [open, setOpen] = useState(false);
	const range: DateRange | undefined =
		value.from || value.to
			? {
					from: value.from ? new Date(value.from) : undefined,
					to: value.to ? new Date(value.to) : undefined,
				}
			: undefined;
	const customLabel =
		preset === "custom" && range?.from
			? `${format(range.from, "MMM d")}${range.to ? ` – ${format(range.to, "MMM d")}` : " –"}`
			: "Custom…";

	return (
		<fieldset className="space-y-1.5">
			<legend className="mb-1.5 text-sm text-muted-foreground">Date</legend>
			<div className="flex flex-wrap gap-1.5">
				<FilterChip
					active={preset === "all"}
					onClick={() => {
						setPreset("all");
						onChange({});
					}}
				>
					All time
				</FilterChip>
				{PRESETS.map((p) => (
					<FilterChip
						key={p.id}
						active={preset === p.id}
						onClick={() => {
							setPreset(p.id);
							onChange({
								from: startOfDay(subDays(new Date(), p.days - 1)).toISOString(),
							});
						}}
					>
						{p.label}
					</FilterChip>
				))}
				<Popover open={open} onOpenChange={setOpen}>
					<PopoverTrigger asChild>
						<button
							type="button"
							aria-pressed={preset === "custom"}
							className={cn(
								"inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								preset === "custom"
									? "bg-primary/10 text-foreground ring-1 ring-primary/40"
									: "bg-muted text-muted-foreground hover:text-foreground",
							)}
						>
							<CalendarDays className="h-3.5 w-3.5" />
							{customLabel}
						</button>
					</PopoverTrigger>
					<PopoverContent align="start" className="w-auto p-0">
						<Calendar
							mode="range"
							numberOfMonths={2}
							defaultMonth={
								preset === "custom" && range?.from
									? range.from
									: subDays(new Date(), 30)
							}
							// A preset isn't a custom range: start a fresh one.
							selected={preset === "custom" ? range : undefined}
							disabled={{ after: new Date() }}
							onSelect={(next) => {
								setPreset("custom");
								onChange({
									from: next?.from
										? startOfDay(next.from).toISOString()
										: undefined,
									to: next?.to ? endOfDayIso(next.to) : undefined,
								});
								if (next?.from && next?.to) setOpen(false);
							}}
						/>
					</PopoverContent>
				</Popover>
			</div>
		</fieldset>
	);
}
