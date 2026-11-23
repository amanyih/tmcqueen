import { cn } from "@/lib/utils";
import type { KeyStat } from "../../engine/metrics";

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const ON_BOARD = new Set(ROWS.join(""));

/**
 * A keyboard tinted by how often each key was missed. Scripts that don't map
 * onto a QWERTY board (Amharic) fall back to a list of the weakest keys.
 */
export function KeyHeatmap({
	keys,
	worst,
}: {
	keys: KeyStat[];
	worst: KeyStat[];
}) {
	const byKey = new Map(keys.map((k) => [k.key, k]));
	const latin =
		keys.length > 0 &&
		keys.every((k) => ON_BOARD.has(k.key) || !/\p{L}/u.test(k.key));

	return (
		<div className="space-y-3">
			<div className="flex items-baseline justify-between">
				<h3 className="text-xs uppercase tracking-wider text-subtle">
					weak keys
				</h3>
				{worst.length > 0 && (
					<span className="text-xs text-muted-foreground">
						worst:{" "}
						<span className="font-mono text-foreground">
							{worst
								.slice(0, 3)
								.map((k) => k.key)
								.join(" ")}
						</span>
					</span>
				)}
			</div>
			{latin ? (
				<fieldset className="space-y-1" aria-label="Mistakes per key">
					{ROWS.map((row, i) => (
						<div
							key={row}
							className="flex gap-1"
							style={{ paddingLeft: `${i * 4}%` }}
						>
							{Array.from(row).map((ch) => {
								const stat = byKey.get(ch);
								const rate = stat?.rate ?? 0;
								return (
									<span
										key={ch}
										title={
											stat
												? `${ch}: ${stat.misses} of ${stat.attempts} wrong${stat.typedAs ? ` (typed “${stat.typedAs}”)` : ""}`
												: `${ch}: not typed`
										}
										className={cn(
											"flex aspect-square min-w-0 max-w-9 flex-1 items-center justify-center rounded-md border font-mono text-sm",
											!stat && "border-dashed text-subtle",
											stat && rate === 0 && "bg-muted text-foreground",
											rate > 0 && "border-error/40 text-foreground",
										)}
										style={
											rate > 0
												? {
														background: `hsl(var(--error) / ${(0.15 + rate * 0.7).toFixed(2)})`,
													}
												: undefined
										}
									>
										{ch}
									</span>
								);
							})}
						</div>
					))}
				</fieldset>
			) : worst.length ? (
				<ul className="flex flex-wrap gap-2">
					{worst.map((k) => (
						<li
							key={k.key}
							className="flex items-center gap-2 rounded-md border px-2 py-1"
						>
							<kbd className="text-base">{k.key}</kbd>
							<span className="font-mono text-xs text-error">
								{Math.round(k.rate * 100)}%
							</span>
						</li>
					))}
				</ul>
			) : null}
			{worst.length === 0 && (
				<p className="text-sm text-muted-foreground">
					No missed keys. Clean lap.
				</p>
			)}
		</div>
	);
}
