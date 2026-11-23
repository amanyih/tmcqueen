"use client";

import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { ApiError } from "@/types/api-error";

type Week = {
	week: string;
	racesCreated: number;
	linkArrivals: number;
	arrivalsPerRace: number;
	rematches: number;
	challenges: number;
	shares: number;
	guestsSignedUp: number;
};

const COLUMNS: [keyof Week, string][] = [
	["racesCreated", "Races"],
	["linkArrivals", "New racers from links"],
	["arrivalsPerRace", "Per race"],
	["rematches", "Rematches"],
	["challenges", "Challenges"],
	["shares", "Shares"],
	["guestsSignedUp", "Guests who signed up"],
];

const weekLabel = (iso: string) =>
	new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});

/** Is racing spreading by itself? Weekly numbers, for admins. */
export default function GrowthPage() {
	const query = useQuery({
		queryKey: ["growth", 12],
		queryFn: () => get<Week[]>("/growth/weekly?weeks=12"),
		retry: false,
	});

	if (query.error) {
		const forbidden =
			query.error instanceof ApiError && query.error.statusCode === 403;
		return (
			<main className="container flex-grow py-16 text-center">
				<h1 className="text-xl font-semibold">Growth</h1>
				<p className="mt-2 text-sm text-muted-foreground">
					{forbidden
						? "This page is for admins (ADMIN_EMAILS on the server)."
						: "Couldn't load the numbers."}
				</p>
			</main>
		);
	}

	const weeks = query.data ?? [];
	const now = weeks.at(-1);
	const max = Math.max(1, ...weeks.map((w) => w.arrivalsPerRace));

	return (
		<main className="container flex-grow space-y-6 py-6 md:py-8">
			<div>
				<p className="text-xs font-medium uppercase tracking-wider text-primary">
					Admin
				</p>
				<h1 className="text-2xl font-semibold tracking-tight">Growth</h1>
				<p className="mt-1 max-w-2xl text-sm text-muted-foreground">
					New racers from links counts people whose first race was someone
					else&apos;s lobby. Divided by races created, it shows whether racing
					spreads by itself: above 1, each race brings in more than one new
					racer.
				</p>
			</div>

			<dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
				{(
					[
						["Races this week", now?.racesCreated],
						["New racers from links", now?.linkArrivals],
						["Per race", now?.arrivalsPerRace],
						["Shares", now?.shares],
					] as const
				).map(([label, value]) => (
					<div key={label} className="rounded-2xl border bg-card p-4">
						<dt className="text-[11px] uppercase tracking-wider text-subtle">
							{label}
						</dt>
						<dd
							className={cn(
								"mt-1 font-mono text-3xl tabular-nums",
								label === "Per race" && (value ?? 0) >= 1 && "text-success",
							)}
						>
							{query.isLoading ? (
								<Skeleton className="h-9 w-16" />
							) : (
								(value ?? 0)
							)}
						</dd>
					</div>
				))}
			</dl>

			<div className="overflow-x-auto rounded-2xl border bg-card">
				<table className="w-full min-w-[44rem] text-sm">
					<caption className="sr-only">Growth by week</caption>
					<thead className="border-b text-left text-xs text-muted-foreground">
						<tr>
							<th scope="col" className="px-4 py-2 font-normal">
								Week of
							</th>
							{COLUMNS.map(([key, label]) => (
								<th
									key={key}
									scope="col"
									className="px-4 py-2 text-right font-normal"
								>
									{label}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{[...weeks].reverse().map((w) => (
							<tr key={w.week} className="border-t first:border-t-0">
								<td className="whitespace-nowrap px-4 py-2">
									{weekLabel(w.week)}
								</td>
								{COLUMNS.map(([key]) => (
									<td
										key={key}
										className="px-4 py-2 text-right font-mono tabular-nums"
									>
										{key === "arrivalsPerRace" ? (
											<span className="inline-flex items-center justify-end gap-2">
												<span
													aria-hidden
													className="h-1.5 rounded-full bg-primary/70"
													style={{
														width: `${(w.arrivalsPerRace / max) * 48}px`,
													}}
												/>
												{w.arrivalsPerRace.toFixed(2)}
											</span>
										) : (
											w[key]
										)}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</main>
	);
}
