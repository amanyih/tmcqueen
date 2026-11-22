"use client";

import { Check } from "lucide-react";
import { type ReactNode, useState } from "react";
import {
	Command,
	CommandEmpty,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { LANGUAGES } from "@/features/shared/languages";
import { cn } from "@/lib/utils";

/**
 * Searchable language list (English name or native name). Wraps any
 * trigger element.
 */
export function LanguageSelect({
	value,
	onChange,
	children,
	align = "start",
}: {
	value: string;
	onChange: (id: string) => void;
	children: ReactNode;
	align?: "start" | "end";
}) {
	const [open, setOpen] = useState(false);
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>{children}</PopoverTrigger>
			<PopoverContent align={align} className="w-64 p-0">
				<Command>
					<CommandInput
						placeholder="Search languages…"
						aria-label="Search languages"
					/>
					<CommandList className="max-h-72">
						<CommandEmpty>No language found.</CommandEmpty>
						{LANGUAGES.map((l) => (
							<CommandItem
								key={l.id}
								value={`${l.name} ${l.nativeName} ${l.code}`}
								onSelect={() => {
									onChange(l.id);
									setOpen(false);
								}}
								className="flex items-center gap-2"
							>
								<Check
									className={cn(
										"h-3.5 w-3.5",
										value === l.id ? "opacity-100" : "opacity-0",
									)}
								/>
								<span className="flex-1">{l.name}</span>
								<span
									className="text-xs text-muted-foreground"
									dir={l.dir}
									lang={l.code}
								>
									{l.nativeName}
								</span>
							</CommandItem>
						))}
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}
