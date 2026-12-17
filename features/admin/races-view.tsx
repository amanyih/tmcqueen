"use client";

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";
import { count, pct, people, shortDay } from "./format";
import type { Races } from "./types";
import {
	AdminHeader,
	DayBars,
	Guide,
	Loadable,
	Panel,
	ShareBars,
	Stat,
	Stats,
} from "./ui";

const STATUS: Record<string, string> = {
	FINISHED: "Ran",
	CANCELLED: "Nobody came",
	WAITING: "Lobby open",
	COUNTDOWN: "Starting",
	RUNNING: "Racing",
};

export function RacesView() {
	const query = useQuery({
		queryKey: ["admin", "races"],
		queryFn: () => get<Races>("/admin/races"),
		retry: false,
	});
	return (
		<>
			<AdminHeader title="Races">
				Races from the last 30 days. Shares of fewer than five races show &lt;5.
			</AdminHeader>
			<Loadable query={query}>
				{(d) => (
					<>
						<Stats label="Last 30 days">
							<Stat
								label="Races opened"
								value={count(d.created)}
								sub={`${pct(d.quickShare)} quick races · ${count(d.grandPrix)} Grand Prix`}
							/>
							<Stat
								label="Ran to the end"
								value={pct(d.finishedShare)}
								sub={`${pct(d.cancelledShare)} cancelled`}
							/>
							<Stat
								label="Racers per race"
								value={d.averageRacers === null ? "—" : d.averageRacers}
								sub={`${pct(d.finishedRacersShare)} of racers finished`}
								hint="People only; ghosts aren't counted."
							/>
							<Stat
								label="Rematched"
								value={pct(d.rematchShare)}
								sub={`${pct(d.ghostShare)} needed ghosts`}
							/>
						</Stats>

						<Panel title="Races run per day" about="Finished races by kind.">
							<DayBars
								label="Races run per day"
								days={d.days}
								series={[
									{ key: "quick", label: "quick", className: "bg-primary/80" },
									{
										key: "custom",
										label: "lobbies",
										className: "bg-primary/40",
									},
									{
										key: "grandPrix",
										label: "Grand Prix",
										className: "bg-gold/80",
									},
								]}
							/>
							<Guide>
								a high ghost share means racers arrive alone: the Grand Prix and
								reminders are how to bring them together. A high rematch share
								means races are fun; protect it.
							</Guide>
						</Panel>

						<div className="grid gap-4 xl:grid-cols-2">
							<Panel
								title="Rating spread"
								about="Accounts past their five placement races."
							>
								<ShareBars
									label="Accounts by race rating"
									rows={d.ratings.map((r) => ({
										label:
											r.from === null
												? `under ${r.to}`
												: r.to === null
													? `${r.from}+`
													: `${r.from}–${r.to}`,
										value: r.people,
										text: people(r.people),
									}))}
								/>
								<Guide>
									a bell around 1000 is expected. Most people far below means
									matchmaking puts beginners against fast typists.
								</Guide>
							</Panel>

							<Panel
								title="Daily Grand Prix"
								about="The last 14. Counts under five show <5."
							>
								{d.grandPrixDays.length ? (
									<table className="w-full text-sm">
										<caption className="sr-only">Recent Grand Prix</caption>
										<thead className="text-left text-xs text-muted-foreground">
											<tr>
												<th scope="col" className="py-1 font-normal">
													Day
												</th>
												<th scope="col" className="py-1 font-normal">
													Outcome
												</th>
												<th scope="col" className="py-1 text-right font-normal">
													Racers
												</th>
												<th scope="col" className="py-1 text-right font-normal">
													Asked for a reminder
												</th>
											</tr>
										</thead>
										<tbody>
											{d.grandPrixDays.map((g) => (
												<tr key={g.date} className="border-t">
													<th
														scope="row"
														className="py-1 text-left font-normal"
													>
														{shortDay(g.date)}
													</th>
													<td className="py-1">
														{STATUS[g.status] ?? g.status}
													</td>
													<td className="py-1 text-right font-mono tabular-nums">
														{people(g.racers)}
													</td>
													<td className="py-1 text-right font-mono tabular-nums">
														{people(g.signups)}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								) : (
									<p className="text-xs text-muted-foreground">
										No Grand Prix has run yet.
									</p>
								)}
							</Panel>
						</div>
					</>
				)}
			</Loadable>
		</>
	);
}
