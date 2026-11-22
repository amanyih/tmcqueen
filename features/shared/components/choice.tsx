"use client";

import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** A compact segmented control (a radio group) for a few options. */
export function Segmented<T extends string | number>({
	label,
	value,
	options,
	onChange,
	disabled,
}: {
	label: string;
	value: T;
	options: { value: T; label: string }[];
	onChange: (value: T) => void;
	disabled?: boolean;
}) {
	return (
		<ToggleGroup.Root
			type="single"
			aria-label={label}
			value={String(value)}
			disabled={disabled}
			onValueChange={(next) => {
				const option = options.find((o) => String(o.value) === next);
				if (option) onChange(option.value);
			}}
			className="inline-flex rounded-lg bg-muted p-0.5"
		>
			{options.map((option) => (
				<ToggleGroup.Item
					key={String(option.value)}
					value={String(option.value)}
					aria-label={option.label}
					className="h-7 rounded-md px-3 text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:hover:text-muted-foreground data-[state=on]:bg-background data-[state=on]:font-medium data-[state=on]:text-foreground data-[state=on]:shadow-sm data-[state=on]:shadow-black/5"
				>
					{option.label}
				</ToggleGroup.Item>
			))}
		</ToggleGroup.Root>
	);
}

/** An on/off pill with a check when on. */
export function ChipSwitch({
	on,
	label,
	icon,
	onToggle,
	disabled,
}: {
	on: boolean;
	label: string;
	icon?: React.ReactNode;
	onToggle: () => void;
	disabled?: boolean;
}) {
	return (
		<button
			type="button"
			aria-pressed={on}
			aria-label={label}
			onClick={onToggle}
			disabled={disabled}
			className={cn(
				"inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-70",
				on
					? "border-primary/40 bg-primary/10 text-primary"
					: "border-border text-muted-foreground enabled:hover:border-foreground/25 enabled:hover:text-foreground",
			)}
		>
			{on ? <Check className="h-3.5 w-3.5" /> : icon}
			{label}
		</button>
	);
}
