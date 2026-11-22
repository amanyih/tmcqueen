"use client";

import {
	Bar,
	BarChart,
	CartesianGrid,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import type { PracticeResult } from "../types";

const axis = {
	stroke: "hsl(var(--muted-foreground))",
	fontSize: 12,
	tickLine: false,
	axisLine: false,
} as const;

const tooltipStyle = {
	contentStyle: {
		background: "hsl(var(--popover))",
		border: "1px solid hsl(var(--border))",
		borderRadius: 8,
		color: "hsl(var(--popover-foreground))",
		fontSize: 12,
	},
	cursor: { stroke: "hsl(var(--border))", fill: "hsl(var(--muted) / 0.4)" },
};

/** WPM of each saved test, oldest → newest. */
export function WpmChart({ results }: { results: PracticeResult[] }) {
	const data = [...results].reverse().map((r, i) => ({
		test: i + 1,
		wpm: Math.round(r.wpm),
		date: new Date(r.createdAt).toLocaleDateString(),
	}));
	return (
		<div
			className="h-64"
			role="img"
			aria-label="WPM per test, oldest to newest"
		>
			<ResponsiveContainer width="100%" height="100%">
				<LineChart
					data={data}
					margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
				>
					<CartesianGrid
						vertical={false}
						stroke="hsl(var(--border))"
						strokeOpacity={0.6}
					/>
					<XAxis dataKey="test" {...axis} />
					<YAxis {...axis} allowDecimals={false} />
					<Tooltip
						{...tooltipStyle}
						labelFormatter={(_, payload) => payload?.[0]?.payload.date ?? ""}
						formatter={(value) => [`${value} WPM`, "Speed"]}
					/>
					<Line
						type="monotone"
						dataKey="wpm"
						stroke="hsl(var(--primary))"
						strokeWidth={2}
						dot={
							data.length <= 30
								? { r: 3, strokeWidth: 0, fill: "hsl(var(--primary))" }
								: false
						}
						activeDot={{
							r: 5,
							stroke: "hsl(var(--background))",
							strokeWidth: 2,
						}}
					/>
				</LineChart>
			</ResponsiveContainer>
		</div>
	);
}

/** Tests completed per day for the last `days` days. */
export function ActivityChart({
	results,
	days = 30,
}: {
	results: PracticeResult[];
	days?: number;
}) {
	const counts = new Map<string, number>();
	for (const r of results) {
		const key = new Date(r.createdAt).toDateString();
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	const today = new Date();
	const data = Array.from({ length: days }, (_, i) => {
		const day = new Date(today);
		day.setDate(today.getDate() - (days - 1 - i));
		return {
			label: day.toLocaleDateString(undefined, {
				month: "short",
				day: "numeric",
			}),
			tests: counts.get(day.toDateString()) ?? 0,
		};
	});
	return (
		<div
			className="h-48"
			role="img"
			aria-label={`Tests per day over the last ${days} days`}
		>
			<ResponsiveContainer width="100%" height="100%">
				<BarChart
					data={data}
					margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
				>
					<CartesianGrid
						vertical={false}
						stroke="hsl(var(--border))"
						strokeOpacity={0.6}
					/>
					<XAxis dataKey="label" {...axis} interval={6} />
					<YAxis {...axis} allowDecimals={false} />
					<Tooltip {...tooltipStyle} formatter={(value) => [value, "Tests"]} />
					<Bar
						dataKey="tests"
						fill="hsl(var(--primary))"
						radius={[4, 4, 0, 0]}
						maxBarSize={14}
					/>
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
}
