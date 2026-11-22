"use client";

import { Check, ChevronsUpDown, Globe } from "lucide-react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandGroup,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { type Language, languages } from "@/features/practice/search-params";
import { cn } from "@/lib/utils";

type LanguagePickerProps = {
	value: Language;
	setValue: (language: Language) => void;
};

export function LanguagePicker({ value, setValue }: LanguagePickerProps) {
	const [open, setOpen] = React.useState(false);
	const current = languages.find((lang) => lang.value === value);

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					variant="outline"
					role="combobox"
					aria-expanded={open}
					aria-label="Language"
					className="w-[150px] justify-between"
				>
					<span className="flex items-center gap-2">
						<Globe className="h-4 w-4 opacity-60" />
						{current?.label ?? "Language"}
					</span>
					<ChevronsUpDown className="h-4 w-4 opacity-50" />
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-[150px] p-0">
				<Command>
					<CommandList>
						<CommandGroup>
							{languages.map((lang) => (
								<CommandItem
									key={lang.value}
									value={lang.value}
									onSelect={() => {
										setValue(lang.value);
										setOpen(false);
									}}
								>
									<Check
										className={cn(
											"h-4 w-4 mr-2",
											value === lang.value ? "opacity-100" : "opacity-0",
										)}
									/>
									{lang.label}
								</CommandItem>
							))}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}
