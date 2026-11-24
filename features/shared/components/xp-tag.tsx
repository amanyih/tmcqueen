import { cn } from "@/lib/utils";

/** "780 XP", "12.4k XP": compact, for 10k and up. */
export function formatXp(xp: number) {
	return xp >= 10_000
		? `${(xp / 1000).toFixed(xp >= 100_000 ? 0 : 1)}k XP`
		: `${xp.toLocaleString()} XP`;
}

/** A typist's total XP in small text beside their name in lists. */
export function XpTag({ xp, className }: { xp?: number; className?: string }) {
	if (xp === undefined || xp === null) return null;
	return (
		<span
			title={`${xp.toLocaleString()} XP from tests, races and badges`}
			className={cn(
				"shrink-0 font-mono text-[11px] font-normal tabular-nums text-subtle",
				className,
			)}
		>
			{formatXp(xp)}
		</span>
	);
}
