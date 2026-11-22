"use client";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { ControlPanelOptionType } from "@/types";

type ControlPanelOptionProps = {
	type: "single" | "multiple";
	items: ControlPanelOptionType[];
	onSelect: (value: string | string[]) => void;
	value: string | string[];
};

const itemClass =
	"h-8 gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-subtle hover:bg-transparent hover:text-foreground data-[state=on]:bg-transparent data-[state=on]:text-primary";

/** A row of quiet text toggles; the active one takes the accent color. */
export function ControlPanelOption({
	type,
	items,
	onSelect,
	value,
}: ControlPanelOptionProps) {
	const children = items.map((item) => (
		<ToggleGroupItem
			key={item.value}
			value={item.value}
			aria-label={item.label}
			className={itemClass}
		>
			{item.icon}
			<span>{item.label}</span>
		</ToggleGroupItem>
	));

	return type === "single" ? (
		<ToggleGroup
			type="single"
			value={value as string}
			onValueChange={(selected: string) => onSelect(selected)}
			className="gap-0"
		>
			{children}
		</ToggleGroup>
	) : (
		<ToggleGroup
			type="multiple"
			value={value as string[]}
			onValueChange={(selected: string[]) => onSelect(selected)}
			className="gap-0"
		>
			{children}
		</ToggleGroup>
	);
}
