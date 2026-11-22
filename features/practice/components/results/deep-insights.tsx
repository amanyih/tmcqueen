import { FINGER_LABEL } from "@/features/shared/keyboard/layouts";
import { cn } from "@/lib/utils";
import type { PracticeMetrics } from "../../engine/metrics";

function Heading({ children }: { children: React.ReactNode }) {
	return (
		<h3 className="mb-3 text-xs uppercase tracking-wider text-subtle">
			{children}
		</h3>
	);
}

const showKey = (s: string) => (s === " " ? "␣" : s);

type Props = { metrics: PracticeMetrics };

export function SlowestPairs({ metrics }: Props) {
	return (
		<section>
			<Heading>slowest letter pairs</Heading>
			{metrics.slowestBigrams.length ? (
				<ul className="space-y-1.5">
					{metrics.slowestBigrams.map((b) => (
						<li
							key={b.bigram}
							className="flex items-center justify-between text-sm"
						>
							<kbd className="font-mono">{b.bigram}</kbd>
							<span className="font-mono text-xs text-muted-foreground">
								{b.avgLatency} ms
								{b.misses > 0 && (
									<span className="ml-2 text-error">{b.misses}✕</span>
								)}
							</span>
						</li>
					))}
				</ul>
			) : (
				<p className="text-sm text-muted-foreground">
					Type a longer test to time letter pairs.
				</p>
			)}
		</section>
	);
}

export function MixUps({ metrics }: Props) {
	const errors = metrics.errorPositions;
	const errorTotal = errors.start + errors.middle + errors.end;
	return (
		<section>
			<Heading>mix-ups</Heading>
			{metrics.confusions.length ? (
				<ul className="space-y-1.5">
					{metrics.confusions.slice(0, 5).map((c) => (
						<li
							key={`${c.expected}${c.typed}`}
							className="flex items-center justify-between text-sm"
						>
							<span className="font-mono">
								{showKey(c.expected)}
								<span className="mx-1.5 text-subtle">→</span>
								<span className="text-error">{showKey(c.typed)}</span>
							</span>
							<span className="font-mono text-xs text-muted-foreground">
								×{c.count}
							</span>
						</li>
					))}
				</ul>
			) : (
				<p className="text-sm text-muted-foreground">No mix-ups.</p>
			)}
			{errorTotal > 0 && (
				<p className="mt-3 text-xs text-muted-foreground">
					Errors at word start {errors.start} · middle {errors.middle} · end{" "}
					{errors.end}
				</p>
			)}
		</section>
	);
}

export function FingerBars({ metrics }: Props) {
	const fingers = metrics.fingers;
	const slowest = Math.max(1, ...fingers.map((f) => f.avgLatency ?? 0));
	const handTotal = metrics.hands.left + metrics.hands.right || 1;
	return (
		<section>
			<Heading>fingers</Heading>
			{fingers.length ? (
				<ul className="space-y-1.5" aria-label="Average key time by finger">
					{fingers.map((f) => (
						<li key={f.finger} className="flex items-center gap-2 text-xs">
							<span className="w-14 shrink-0 text-muted-foreground">
								{FINGER_LABEL[f.finger]}
							</span>
							<span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
								<span
									className={cn(
										"block h-full rounded-full",
										f.misses / f.attempts > 0.08 ? "bg-error" : "bg-primary",
									)}
									style={{ width: `${((f.avgLatency ?? 0) / slowest) * 100}%` }}
								/>
							</span>
							<span className="w-12 shrink-0 text-right font-mono text-muted-foreground">
								{f.avgLatency ?? "–"} ms
							</span>
						</li>
					))}
				</ul>
			) : (
				<p className="text-sm text-muted-foreground">
					Finger stats need a Latin-letter test.
				</p>
			)}
			{fingers.length > 0 && (
				<p className="mt-3 text-xs text-muted-foreground">
					Left hand {Math.round((metrics.hands.left / handTotal) * 100)}% ·
					right {Math.round((metrics.hands.right / handTotal) * 100)}%
				</p>
			)}
		</section>
	);
}

export function Rhythm({ metrics }: Props) {
	return (
		<section>
			<Heading>rhythm</Heading>
			<dl className="grid grid-cols-2 gap-3">
				<div>
					<dt className="text-xs text-muted-foreground">key-to-key spread</dt>
					<dd className="font-mono text-lg">
						±{metrics.rhythm.latencyStdDev} ms
					</dd>
				</div>
				<div>
					<dt className="text-xs text-muted-foreground">longest pause</dt>
					<dd className="font-mono text-lg">
						{(metrics.rhythm.longestPause / 1000).toFixed(1)}s
					</dd>
				</div>
			</dl>
		</section>
	);
}
