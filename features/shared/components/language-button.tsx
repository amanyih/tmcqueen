"use client";

import { ChevronsUpDown, Globe } from "lucide-react";
import { forwardRef } from "react";
import { languageInfo } from "@/features/shared/languages";
import { cn } from "@/lib/utils";

/** A compact trigger showing the current language (for LanguageSelect). */
export const LanguageButton = forwardRef<
	HTMLButtonElement,
	React.ComponentProps<"button"> & {
		language: string;
		label?: string;
		/** Text in place of the language name (e.g. "All languages"). */
		display?: string;
	}
>(({ language, label = "Language", display, className, ...props }, ref) => (
	<button
		ref={ref}
		type="button"
		aria-label={label}
		className={cn(
			"inline-flex h-8 items-center gap-2 rounded-lg bg-muted px-3 text-[13px] font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
			className,
		)}
		{...props}
	>
		<Globe className="h-3.5 w-3.5 text-muted-foreground" />
		{display ?? languageInfo(language).name}
		<ChevronsUpDown className="h-3.5 w-3.5 text-subtle" />
	</button>
));
LanguageButton.displayName = "LanguageButton";
