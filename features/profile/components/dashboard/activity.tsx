"use client";

import { cn } from "@/lib/utils";
import type { Dashboard } from "../../dashboard-types";

/** Five sequential steps of the brand hue (0 = none). */
const STEP_ALPHA = [0, 0.22, 0.42, 0.66, 0.95];

function step(value: number, max: number) {
	if (value <= 0) return 0;
	return Math.min(4, Math.max(1, Math.ceil((value / Math.max(1, max)) * 4)));
}

const cellStyle = (s: number) =>
	s === 0
		? undefined
		: { background: `hsl(var(--primary) / ${STEP_ALPHA[s]})` };

function Scale() {
	return (
		<div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
			less
			{STEP_ALPHA.map((_, s) => (
				<span
					key={s}
					className={cn("h-2.5 w-2.5 rounded-[3px]", s === 0 && "bg-muted")}
					style={cellStyle(s)}
				/>
			))}
			more
		</div>
	);
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** The last 53 weeks, one square per day, shaded by tests. */
export function ActivityCalendar({ data }: { data: Dashboard }) {
	const byDay = new Map(data.calendar.map((c) => [c.day, c]));
	const max = Math.max(1, ...data.calendar.map((c) => c.tests));
	const today = new Date();
	const end = new Date(
		Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
	);
	const start = new Date(end);
	start.setUTCDate(start.getUTCDate() - 7 * 52 - end.getUTCDay());
	const weeks: Date[][] = [];
	for (const d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
		if (d.getUTCDay() === 0) weeks.push([]);
		weeks[weeks.length - 1].push(new Date(d));
	}
	const total = data.calendar.reduce((n, c) => n + c.tests, 0);

	return (
		<div className="space-y-3">
			<section
				className="overflow-x-auto pb-1"
				aria-label="Practice calendar"
				// biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling region must be reachable by keyboard
				tabIndex={0}
				// Open at today's end of the year when it doesn't fit.
				ref={(el) => {
					if (el) el.scrollLeft = el.scrollWidth;
				}}
			>
				<div className="inline-flex flex-col gap-1">
					<div className="flex gap-[3px] pl-0 text-[10px] text-muted-foreground">
						{weeks.map((w, i) => {
							const first = w[0];
							const show = first.getUTCDate() <= 7 && i > 0;
							return (
								<span
									key={iso(first)}
									className="w-[11px] overflow-visible whitespace-nowrap"
								>
									{show
										? first.toLocaleDateString(undefined, {
												month: "short",
												timeZone: "UTC",
											})
										: ""}
								</span>
							);
						})}
					</div>
					<div
						className="flex gap-[3px]"
						role="img"
						aria-label={`${total} tests in the last year`}
					>
						{weeks.map((w) => (
							<div key={iso(w[0])} className="flex flex-col gap-[3px]">
								{w.map((d) => {
									const c = byDay.get(iso(d));
									const s = step(c?.tests ?? 0, max);
									return (
										<span
											key={iso(d)}
											title={`${d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}: ${c?.tests ?? 0} tests${c ? `, ${Math.round(c.ms / 60000)} min` : ""}`}
											className={cn(
												"h-[11px] w-[11px] rounded-[3px]",
												s === 0 && "bg-muted",
											)}
											style={cellStyle(s)}
										/>
									);
								})}
							</div>
						))}
					</div>
				</div>
			</section>
			<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
				<span>
					{total} tests in the last year · {data.calendar.length} active days
				</span>
				<Scale />
			</div>
		</div>
	);
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** When you practise: weekday × hour of day (your local time). */
export function HourGrid({ data }: { data: Dashboard }) {
	const grid = new Map(data.hours.map((h) => [`${h.dow}:${h.hour}`, h.tests]));
	const max = Math.max(1, ...data.hours.map((h) => h.tests));
	const busiest = [...data.hours].sort((a, b) => b.tests - a.tests)[0];
	return (
		<div className="space-y-3">
			<div className="overflow-x-auto">
				<table className="border-separate border-spacing-[3px] text-[10px] text-muted-foreground">
					<caption className="sr-only">Tests by weekday and hour</caption>
					<thead>
						<tr>
							<th scope="col" />
							{Array.from({ length: 24 }, (_, h) => (
								<th key={h} scope="col" className="w-3 font-normal">
									{h % 6 === 0 ? h : ""}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{DAYS.map((day, dow) => (
							<tr key={day}>
								<th scope="row" className="pr-1 text-left font-normal">
									{day}
								</th>
								{Array.from({ length: 24 }, (_, hour) => {
									const tests = grid.get(`${dow}:${hour}`) ?? 0;
									const s = step(tests, max);
									return (
										<td
											key={hour}
											title={`${day} ${hour}:00: ${tests} tests`}
											className={cn(
												"h-3 w-3 rounded-[3px] p-0",
												s === 0 && "bg-muted",
											)}
											style={cellStyle(s)}
										/>
									);
								})}
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
				<span>
					{busiest
						? `Most often ${DAYS[busiest.dow]}s around ${busiest.hour}:00`
						: "No practice yet."}
				</span>
				<Scale />
			</div>
		</div>
	);
}
