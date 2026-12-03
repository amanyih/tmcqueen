"use client";

import { Palette } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
	applyColorScheme,
	COLOR_SCHEMES,
	type ColorScheme,
	readColorScheme,
} from "../theme/color-schemes";

export function Swatches({ colors }: { colors: readonly string[] }) {
	return (
		<span className="flex -space-x-1" aria-hidden>
			{colors.map((color) => (
				<span
					key={color}
					className="h-3.5 w-3.5 rounded-full ring-2 ring-popover"
					style={{ backgroundColor: color }}
				/>
			))}
		</span>
	);
}

/** Picks the color scheme (independent of light/dark mode). */
export const ThemeSwitcher = () => {
	const [scheme, setScheme] = useState<ColorScheme | null>(null);

	useEffect(() => setScheme(readColorScheme()), []);

	const current = COLOR_SCHEMES.find((s) => s.name === scheme);

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="sm"
					aria-label={`${current?.label ?? "Colors"} color scheme`}
					className="gap-2 text-muted-foreground"
				>
					<Palette size={15} />
					<span>{current?.label ?? "Colors"}</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				{COLOR_SCHEMES.map((option) => (
					<DropdownMenuItem
						key={option.name}
						onClick={() => {
							applyColorScheme(option.name);
							setScheme(option.name);
						}}
						className={cn(
							"flex cursor-pointer items-center justify-between gap-4",
							scheme === option.name && "text-primary",
						)}
					>
						{option.label}
						<Swatches colors={option.swatches} />
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
};
