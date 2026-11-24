"use client";

import {
	Area,
	CartesianGrid,
	ComposedChart,
	Line,
	ResponsiveContainer,
	Scatter,
	Tooltip,
	type TooltipProps,
	XAxis,
	YAxis,
} from "recharts";
import type { SecondSample } from "../../engine/metrics";

const axis = {
	stroke: "hsl(var(--text-subtle))",
	fontSize: 11,
	tickLine: false,
	axisLine: false,
} as const;

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
	const point = payload?.[0]?.payload as SecondSample | undefined;
	if (!active || !point) return null;
	return (
		<div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-lg shadow-black/5">
			<p className="mb-1 font-medium text-foreground">{point.second}s</p>
			<p className="flex justify-between gap-4 text-muted-foreground">
				<span className="flex items-center gap-1.5">
					<span className="h-0.5 w-3 rounded bg-primary" /> wpm
				</span>
				<span className="font-mono text-foreground">
					{Math.round(point.wpm)}
				</span>
			</p>
			<p className="flex justify-between gap-4 text-muted-foreground">
				<span className="flex items-center gap-1.5">
					<span className="h-0.5 w-3 rounded bg-chart-2" /> raw
				</span>
				<span className="font-mono text-foreground">
					{Math.round(point.raw)}
				</span>
			</p>
			{point.errors > 0 && (
				<p className="flex justify-between gap-4 text-muted-foreground">
					<span className="flex items-center gap-1.5">
						<span className="text-error">✕</span> errors
					</span>
					<span className="font-mono text-foreground">{point.errors}</span>
				</p>
			)}
		</div>
	);
}

function ErrorMark(props: { cx?: number; cy?: number }) {
	const { cx = 0, cy = 0 } = props;
	return (
		<g stroke="hsl(var(--error))" strokeWidth={2} strokeLinecap="round">
			<line x1={cx - 3.5} y1={cy - 3.5} x2={cx + 3.5} y2={cy + 3.5} />
			<line x1={cx - 3.5} y1={cy + 3.5} x2={cx + 3.5} y2={cy - 3.5} />
		</g>
	);
}

/** Net speed so far and raw speed per second, with error marks on raw. */
export function SpeedChart({ series }: { series: SecondSample[] }) {
	const data = series.map((s) => ({ ...s, errorMark: s.raw }));
	// Only seconds with mistakes get a mark (null points would still render).
	const errorPoints = data.filter((s) => s.errors > 0);

	return (
		<figure className="space-y-2">
			<figcaption className="flex items-center gap-4 text-xs text-muted-foreground">
				<span className="flex items-center gap-1.5">
					<span className="h-0.5 w-4 rounded bg-primary" /> wpm
				</span>
				<span className="flex items-center gap-1.5">
					<span className="h-0.5 w-4 rounded bg-chart-2" /> raw
				</span>
				<span className="flex items-center gap-1.5">
					<span className="text-error">✕</span> errors
				</span>
			</figcaption>
			<div
				className="h-52 w-full"
				role="img"
				aria-label="Typing speed for each second of the test"
			>
				<ResponsiveContainer width="100%" height="100%">
					<ComposedChart
						data={data}
						margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
					>
						<defs>
							<linearGradient id="wpm-fill" x1="0" y1="0" x2="0" y2="1">
								<stop
									offset="0%"
									stopColor="hsl(var(--primary))"
									stopOpacity={0.28}
								/>
								<stop
									offset="100%"
									stopColor="hsl(var(--primary))"
									stopOpacity={0}
								/>
							</linearGradient>
						</defs>
						<CartesianGrid
							vertical={false}
							stroke="hsl(var(--border))"
							strokeOpacity={0.7}
						/>
						<XAxis
							dataKey="second"
							type="number"
							domain={[1, Math.max(2, data.length)]}
							allowDecimals={false}
							{...axis}
							tickFormatter={(s) => `${s}s`}
							minTickGap={24}
						/>
						<YAxis {...axis} allowDecimals={false} width={32} />
						<Tooltip
							content={<ChartTooltip />}
							cursor={{ stroke: "hsl(var(--border))" }}
						/>
						<Line
							type="monotone"
							dataKey="raw"
							stroke="hsl(var(--chart-2))"
							strokeWidth={1.5}
							dot={false}
							activeDot={{ r: 3, strokeWidth: 0 }}
							isAnimationActive={false}
						/>
						<Area
							type="monotone"
							dataKey="wpm"
							stroke="hsl(var(--primary))"
							strokeWidth={2}
							fill="url(#wpm-fill)"
							activeDot={{
								r: 4,
								stroke: "hsl(var(--background))",
								strokeWidth: 2,
							}}
							isAnimationActive={false}
						/>
						{/* Recharts treats empty `data` as "use the chart's data", which
						    would mark every second of a clean run. */}
						{errorPoints.length > 0 && (
							<Scatter
								data={errorPoints}
								dataKey="errorMark"
								shape={<ErrorMark />}
								isAnimationActive={false}
							/>
						)}
					</ComposedChart>
				</ResponsiveContainer>
			</div>
		</figure>
	);
}
