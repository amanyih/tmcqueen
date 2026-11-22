import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The McQueen mark: a slanted "M" drawn as one stroke inside an accent tile,
 * like a word typed at speed. Colors follow the active scheme.
 */
export function LogoMark({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 32 32"
			className={cn("h-7 w-7 shrink-0", className)}
			aria-hidden
			focusable="false"
		>
			<title>McQueen</title>
			<rect width="32" height="32" rx="8" className="fill-primary" />
			<path
				d="M8.5 22 L12 10 L16 18 L20 10 L23.5 22"
				fill="none"
				strokeWidth="2.75"
				strokeLinecap="round"
				strokeLinejoin="round"
				className="stroke-primary-foreground"
				transform="skewX(-8) translate(2 0)"
			/>
		</svg>
	);
}

export function Logo({
	className,
	showWordmark = true,
}: {
	className?: string;
	showWordmark?: boolean;
}) {
	return (
		<Link
			href="/"
			aria-label="Typing McQueen home"
			className={cn(
				"group inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				className,
			)}
		>
			<LogoMark className="transition-transform duration-200 group-hover:-rotate-6" />
			{showWordmark && (
				<span className="text-[17px] font-semibold tracking-tight text-foreground">
					mcqueen
				</span>
			)}
		</Link>
	);
}
