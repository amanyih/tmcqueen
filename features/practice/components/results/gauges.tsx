/** Polar → cartesian on a circle centered at (cx, cy); 0° points up. */
function point(cx: number, cy: number, r: number, deg: number) {
	const rad = ((deg - 90) * Math.PI) / 180;
	return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
	const start = point(cx, cy, r, from);
	const end = point(cx, cy, r, to);
	const large = to - from > 180 ? 1 : 0;
	return `M ${start.x} ${start.y} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y}`;
}

const SWEEP_FROM = -120;
const SWEEP_TO = 120;

/** A round "nice" top of scale above both values. */
function scaleMax(...values: number[]) {
	const top = Math.max(100, ...values) * 1.15;
	return Math.ceil(top / 20) * 20;
}

/**
 * Speedometer: the arc fills to your WPM; a gold notch marks your previous
 * best when there is one.
 */
export function SpeedGauge({
	wpm,
	best,
}: {
	wpm: number;
	best?: number | null;
}) {
	const max = scaleMax(wpm, best ?? 0);
	const angle = (v: number) =>
		SWEEP_FROM + (Math.min(v, max) / max) * (SWEEP_TO - SWEEP_FROM);
	const ticks = Array.from({ length: max / 20 + 1 }, (_, i) => i * 20);
	const cx = 110;
	const cy = 110;

	return (
		<figure
			className="relative w-[220px]"
			role="img"
			aria-label={`${Math.round(wpm)} words per minute${best ? `, previous best ${Math.round(best)}` : ""}`}
		>
			<svg viewBox="0 0 220 180" className="w-full" aria-hidden>
				<title>Speed gauge</title>
				<path
					d={arc(cx, cy, 92, SWEEP_FROM, SWEEP_TO)}
					fill="none"
					stroke="hsl(var(--border))"
					strokeWidth={10}
					strokeLinecap="round"
				/>
				{wpm > 0 && (
					<path
						d={arc(cx, cy, 92, SWEEP_FROM, angle(wpm))}
						fill="none"
						stroke="hsl(var(--primary))"
						strokeWidth={10}
						strokeLinecap="round"
						pathLength={1}
						className="gauge-sweep"
					/>
				)}
				{ticks.map((t) => {
					const a = point(cx, cy, 76, angle(t));
					const b = point(cx, cy, t % 40 === 0 ? 70 : 73, angle(t));
					return (
						<line
							key={t}
							x1={a.x}
							y1={a.y}
							x2={b.x}
							y2={b.y}
							stroke="hsl(var(--text-subtle))"
							strokeWidth={t % 40 === 0 ? 1.5 : 1}
						/>
					);
				})}
				{best
					? (() => {
							const a = point(cx, cy, 104, angle(best));
							const b = point(cx, cy, 82, angle(best));
							return (
								<line
									x1={a.x}
									y1={a.y}
									x2={b.x}
									y2={b.y}
									stroke="hsl(var(--gold))"
									strokeWidth={3}
									strokeLinecap="round"
								/>
							);
						})()
					: null}
			</svg>
			<figcaption className="absolute inset-x-0 top-[62px] flex flex-col items-center">
				<span
					className="font-mono text-6xl font-medium leading-none tracking-tight tabular-nums"
					data-testid="result-wpm"
				>
					{Math.round(wpm)}
				</span>
				<span className="mt-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">
					wpm
				</span>
			</figcaption>
		</figure>
	);
}

/** Accuracy as a ring with the percentage in the middle. */
export function AccuracyRing({
	value,
	label,
}: {
	value: number;
	label: string;
}) {
	const r = 34;
	const circumference = 2 * Math.PI * r;
	const filled = (Math.min(100, Math.max(0, value)) / 100) * circumference;
	return (
		<div className="flex flex-col items-center gap-1">
			<div className="relative h-[88px] w-[88px]">
				<svg
					viewBox="0 0 88 88"
					className="h-full w-full -rotate-90"
					aria-hidden
				>
					<title>Accuracy</title>
					<circle
						cx={44}
						cy={44}
						r={r}
						fill="none"
						stroke="hsl(var(--border))"
						strokeWidth={6}
					/>
					<circle
						cx={44}
						cy={44}
						r={r}
						fill="none"
						stroke="hsl(var(--foreground))"
						strokeWidth={6}
						strokeLinecap="round"
						strokeDasharray={`${filled} ${circumference}`}
					/>
				</svg>
				<span className="absolute inset-0 flex items-center justify-center font-mono text-lg tabular-nums">
					{label}
				</span>
			</div>
			<span className="text-xs text-muted-foreground">accuracy</span>
		</div>
	);
}
