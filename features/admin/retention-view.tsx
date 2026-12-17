"use client";

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { count, pct, people, SMALL, shortDay } from "./format";
import type { Retention } from "./types";
import {
	AdminHeader,
	Guide,
	Loadable,
	Panel,
	ShareBars,
	Stat,
	Stats,
} from "./ui";

const GROUP_LABEL: Record<string, string> = {
	invites: "Race invites",
	friends: "Friends",
	progress: "Levels and badges",
	reminders: "Reminders",
	race_results: "Race results",
};

/** Cell colour: deeper for a higher share still coming back. */
const shade = (v: number | null) =>
	v === null
		? ""
		: v >= 0.4
			? "bg-success/30"
			: v >= 0.2
				? "bg-success/15"
				: v > 0
					? "bg-muted"
					: "";

export function RetentionView() {
	const query = useQuery({
		queryKey: ["admin", "retention"],
		queryFn: () => get<Retention>("/admin/retention"),
		retry: false,
	});
	return (
		<>
			<AdminHeader title="Retention">
				Do people come back? New accounts are grouped by the week they signed
				up; each column is the share still active that many weeks later. Weeks
				start on Monday (UTC).
			</AdminHeader>
			<Loadable query={query}>
				{(d) => (
					<>
						<Panel
							title="Signup weeks"
							about={`A week with fewer than ${d.minGroup} new accounts shows ${SMALL} and no shares, so nobody can be picked out.`}
						>
							<div className="overflow-x-auto">
								<table className="w-full min-w-[36rem] text-sm">
									<caption className="sr-only">
										Share of each signup week still active later
									</caption>
									<thead className="text-left text-xs text-muted-foreground">
										<tr>
											<th scope="col" className="py-1.5 pr-3 font-normal">
												Signed up
											</th>
											<th
												scope="col"
												className="py-1.5 pr-3 text-right font-normal"
											>
												Accounts
											</th>
											{Array.from({ length: 7 }, (_, i) => (
												<th
													key={i}
													scope="col"
													className="px-1 py-1.5 text-center font-normal"
												>
													Week {i + 1}
												</th>
											))}
										</tr>
									</thead>
									<tbody>
										{[...d.cohorts].reverse().map((c) => (
											<tr key={c.week} className="border-t">
												<th
													scope="row"
													className="py-1.5 pr-3 text-left font-normal"
												>
													{shortDay(c.week)}
												</th>
												<td className="py-1.5 pr-3 text-right font-mono tabular-nums">
													{people(c.size)}
												</td>
												{Array.from({ length: 7 }, (_, i) => {
													const v = c.returned[i];
													return (
														<td
															key={i}
															className={cn(
																"px-1 py-1.5 text-center font-mono text-xs tabular-nums",
																v !== undefined && shade(v),
															)}
														>
															{v === undefined
																? ""
																: c.size === null
																	? ""
																	: pct(v)}
														</td>
													);
												})}
											</tr>
										))}
									</tbody>
								</table>
							</div>
							<Guide>
								the first column is the one to watch. For a free tool, a quarter
								of new accounts active in week 1 is solid; under 10% means the
								first visit isn't landing. Later columns flattening out (rather
								than falling to zero) means a core group has formed.
							</Guide>
						</Panel>

						<div className="grid gap-4 xl:grid-cols-2">
							<Panel
								title="How often accounts show up"
								about="Accounts active in the last 30 days, by how many days they were active."
							>
								<ShareBars
									label="Days active in the last 30"
									rows={d.regularity.map((r) => ({
										label: `${r.days} ${r.days === "1" ? "day" : "days"}`,
										value: r.people,
										text: people(r.people),
									}))}
								/>
								<Guide>
									a growing 5–14 and 15+ means habits; a big "1 day" means
									people try it once.
								</Guide>
							</Panel>

							<Panel
								title="Streak reminders"
								about="Last 14 days: reminders sent, and the share who played that day's daily."
							>
								<Stats label="Streak reminders">
									<Stat label="Sent" value={count(d.reminders.sent)} />
									<Stat
										label="Played the same day"
										value={pct(d.reminders.playedSameDay)}
									/>
								</Stats>
								<Guide>
									above a third, reminders are earning their place. If it's low
									and opt-outs below are high, send fewer.
								</Guide>
							</Panel>
						</div>

						<Panel
							title="Notifications turned off"
							about="Share of accounts that muted each kind in Settings."
						>
							<ShareBars
								label="Notification groups muted"
								outOf={1}
								rows={d.mutedGroups.map((g) => ({
									label: GROUP_LABEL[g.group] ?? g.group,
									value: g.share,
									text: pct(g.share),
								}))}
							/>
							<Guide>
								a kind muted by more than a fifth of people is too noisy or not
								useful enough.
							</Guide>
						</Panel>
					</>
				)}
			</Loadable>
		</>
	);
}
