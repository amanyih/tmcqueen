import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** "+16" in green or "−16" muted, for how a race moved a rating. */
export function RatingChange({
	change,
	className,
}: {
	change: number | null | undefined;
	className?: string;
}) {
	if (change === null || change === undefined) return null;
	const up = change > 0;
	const Icon = up ? ArrowUpRight : ArrowDownRight;
	return (
		<span
			className={cn(
				"inline-flex items-center gap-0.5 font-mono tabular-nums",
				up ? "text-success" : change < 0 ? "text-destructive" : "text-subtle",
				className,
			)}
			title={`Rating ${up ? "up" : change < 0 ? "down" : "unchanged"}${change ? ` ${Math.abs(change)}` : ""}`}
		>
			{change !== 0 && <Icon className="h-3 w-3" aria-hidden />}
			{up ? "+" : change < 0 ? "−" : "±"}
			{Math.abs(change)}
		</span>
	);
}

export type MyRating = {
	rating: number;
	peak: number;
	races: number;
	provisional: boolean;
	placed: boolean;
	racesToPlace: number;
	rank: number | null;
};
