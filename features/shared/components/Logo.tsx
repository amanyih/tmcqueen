import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The Keys mark: a keycap, tilted a little like it was just pressed, with a
 * K on its face. Colors follow the active scheme.
 */
export function LogoMark({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 36 36"
			className={cn("h-7 w-7 shrink-0 overflow-visible", className)}
			aria-hidden
			focusable="false"
		>
			<title>Keys</title>
			<g transform="rotate(-8 18 18)">
				{/* key body (the side you see under the cap) */}
				<rect
					x="3"
					y="5"
					width="30"
					height="29"
					rx="8"
					className="fill-primary brightness-75"
					style={{ filter: "brightness(0.72)" }}
				/>
				{/* cap face */}
				<rect
					x="3"
					y="2"
					width="30"
					height="28"
					rx="8"
					className="fill-primary"
				/>
				<rect
					x="6.5"
					y="4.5"
					width="23"
					height="21.5"
					rx="5.5"
					className="fill-primary-foreground"
					opacity="0.14"
				/>
				{/* K */}
				<path
					d="M13.4 9.5 V22.5 M22.6 9.5 L14.2 16.6 L23.2 22.5"
					fill="none"
					strokeWidth="3"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="stroke-primary-foreground"
				/>
			</g>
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
			aria-label="Keys home"
			className={cn(
				"group inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
				className,
			)}
		>
			<LogoMark className="transition-transform duration-150 group-hover:translate-y-px group-active:translate-y-0.5" />
			{showWordmark && (
				<span className="text-[18px] font-semibold tracking-tight text-foreground">
					keys
				</span>
			)}
		</Link>
	);
}
