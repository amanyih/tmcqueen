import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The always-dark racing surface: speed lines, a glow of the accent color.
 * `pace` speeds the lines up while a race is on.
 */
export function PitPanel({
	children,
	className,
	pace = "idle",
	label,
}: {
	children: ReactNode;
	className?: string;
	pace?: "idle" | "racing";
	label?: string;
}) {
	return (
		<section
			aria-label={label}
			className={cn(
				"dark relative isolate overflow-hidden rounded-3xl border border-white/5 bg-[#0c0b0b] text-white",
				className,
			)}
		>
			<div
				aria-hidden
				className={cn(
					"absolute inset-0 -z-10 animate-speed-lines [background-image:repeating-linear-gradient(90deg,transparent_0_60px,hsl(var(--primary)/0.14)_60px_62px,transparent_62px_130px)]",
					pace === "racing"
						? "opacity-80 [animation-duration:0.5s]"
						: "opacity-50",
				)}
			/>
			<div
				aria-hidden
				className="absolute inset-0 -z-10 bg-[radial-gradient(50rem_20rem_at_0%_120%,hsl(var(--primary)/0.30),transparent_60%)]"
			/>
			{children}
		</section>
	);
}
