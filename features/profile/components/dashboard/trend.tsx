"use client";

import {
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	type TooltipProps,
	XAxis,
	YAxis,
} from "recharts";
import type { Dashboard } from "../../dashboard-types";

const axis = {
	stroke: "hsl(var(--muted-foreground))",
	fontSize: 11,
	tickLine: false,
	axisLine: false,
} as const;

const label = (at: string, bucket: Dashboard["bucket"]) => {
	const d = new Date(at);
	const text = d.toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});
	return bucket === "week" ? `Week of ${text}` : text;
};

type Point = Dashboard["trend"][number] & { label: string };

function SpeedTip({ active, payload }: TooltipProps<number, string>) {
	const p = payload?.[0]?.payload as Point | undefined;
	if (!active || !p) return null;
	return (
		<div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
			<p className="mb-1 font-medium">{p.label}</p>
			<p>
				Average <span className="font-mono">{Math.round(p.wpm)} wpm</span>
			</p>
			<p>
				Best <span className="font-mono">{Math.round(p.best)} wpm</span>
			</p>
			<p className="text-muted-foreground">
				Raw {Math.round(p.raw)} · {p.tests} {p.tests === 1 ? "test" : "tests"}
			</p>
		</div>
	);
}

function AccuracyTip({ active, payload }: TooltipProps<number, string>) {
	const p = payload?.[0]?.payload as Point | undefined;
	if (!active || !p) return null;
	return (
		<div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
			<p className="font-medium">{p.label}</p>
			<p>
				Accuracy <span className="font-mono">{p.accuracy.toFixed(1)}%</span>
			</p>
		</div>
	);
}

/** Speed over time (average and best, one wpm axis) and accuracy below it. */
export function Trend({ data }: { data: Dashboard }) {
	const points: Point[] = data.trend.map((t) => ({
		...t,
		label: label(t.at, data.bucket),
	}));
	if (points.length < 2) {
		return (
			<p className="py-10 text-center text-sm text-muted-foreground">
				{points.length
					? "One more day of practice and your trend shows up here."
					: "No practice in this range yet."}
			</p>
		);
	}
	const tick = (at: string) =>
		new Date(at).toLocaleDateString(undefined, {
			month: "short",
			day: "numeric",
			timeZone: "UTC",
		});
	return (
		<div className="space-y-4">
			<div className="flex items-center gap-4 text-xs text-muted-foreground">
				<span className="inline-flex items-center gap-1.5">
					<span className="h-0.5 w-4 rounded-full bg-primary" /> average wpm
				</span>
				<span className="inline-flex items-center gap-1.5">
					<span className="w-4 border-t-2 border-dashed border-foreground/50" />{" "}
					best wpm
				</span>
			</div>
			<div
				className="h-56"
				role="img"
				aria-label="Average and best speed over time"
			>
				<ResponsiveContainer width="100%" height="100%">
					<LineChart
						data={points}
						margin={{ top: 6, right: 8, left: 0, bottom: 0 }}
					>
						<CartesianGrid
							vertical={false}
							stroke="hsl(var(--border))"
							strokeOpacity={0.6}
						/>
						<XAxis
							dataKey="at"
							tickFormatter={tick}
							minTickGap={28}
							{...axis}
						/>
						<YAxis {...axis} allowDecimals={false} width={36} />
						<Tooltip
							content={<SpeedTip />}
							cursor={{ stroke: "hsl(var(--border))" }}
						/>
						<Line
							type="monotone"
							dataKey="best"
							stroke="hsl(var(--foreground) / 0.5)"
							strokeWidth={2}
							strokeDasharray="5 4"
							dot={false}
							activeDot={{ r: 4 }}
							isAnimationActive={false}
						/>
						<Line
							type="monotone"
							dataKey="wpm"
							stroke="hsl(var(--primary))"
							strokeWidth={2}
							dot={
								points.length <= 14
									? { r: 3, strokeWidth: 0, fill: "hsl(var(--primary))" }
									: false
							}
							activeDot={{ r: 5 }}
							isAnimationActive={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
			<div>
				<p className="mb-1 text-xs text-muted-foreground">Accuracy</p>
				<div className="h-24" role="img" aria-label="Accuracy over time">
					<ResponsiveContainer width="100%" height="100%">
						<LineChart
							data={points}
							margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
						>
							<CartesianGrid
								vertical={false}
								stroke="hsl(var(--border))"
								strokeOpacity={0.6}
							/>
							<XAxis dataKey="at" hide />
							<YAxis
								{...axis}
								width={36}
								domain={[
									(min: number) => Math.max(0, Math.floor(min - 2)),
									100,
								]}
								tickFormatter={(v) => `${v}%`}
							/>
							<Tooltip
								content={<AccuracyTip />}
								cursor={{ stroke: "hsl(var(--border))" }}
							/>
							<Line
								type="monotone"
								dataKey="accuracy"
								stroke="hsl(var(--foreground) / 0.7)"
								strokeWidth={2}
								dot={false}
								activeDot={{ r: 4 }}
								isAnimationActive={false}
							/>
						</LineChart>
					</ResponsiveContainer>
				</div>
			</div>
		</div>
	);
}
