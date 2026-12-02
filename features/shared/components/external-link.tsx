import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A link to another website: underlined with a small arrow so it reads as a
 * link that leaves the site, and opened in a new tab.
 */
export function ExternalLink({
	href,
	children,
	className,
}: {
	href: string;
	children: ReactNode;
	className?: string;
}) {
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			className={cn(
				"group/ext inline-flex items-baseline gap-0.5 rounded-sm font-medium text-foreground underline decoration-foreground/30 decoration-1 underline-offset-4 transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				className,
			)}
		>
			{children}
			<ArrowUpRight
				aria-hidden
				className="h-[0.85em] w-[0.85em] self-center text-foreground/50 transition-transform group-hover/ext:-translate-y-px group-hover/ext:translate-x-px group-hover/ext:text-primary"
			/>
			<span className="sr-only"> (opens in a new tab)</span>
		</a>
	);
}

/** The three sites Keys is adapted from. */
export const ORIGINS = {
	monkeytype: { name: "monkeytype", href: "https://monkeytype.com" },
	keybr: { name: "keybr", href: "https://www.keybr.com" },
	typeracer: { name: "TypeRacer", href: "https://play.typeracer.com" },
} as const;
