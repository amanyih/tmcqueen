"use client";

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";
import { change, count, pct } from "./format";
import type { Overview } from "./types";
import {
	AdminHeader,
	DayBars,
	Guide,
	Loadable,
	Panel,
	Stat,
	Stats,
} from "./ui";

export function OverviewView() {
	const query = useQuery({
		queryKey: ["admin", "overview"],
		queryFn: () => get<Overview>("/admin/overview"),
		retry: false,
	});
	return (
		<>
			<AdminHeader title="Overview">
				Who's showing up and what they do. "Active" means someone finished a
				test, raced, played the daily or typed in the extension that day (UTC).
				Weeks compare the last seven whole days with the seven before.
			</AdminHeader>
			<Loadable query={query}>
				{(d) => (
					<>
						<Stats label="Active people">
							<Stat
								label="Active yesterday"
								value={count(d.active.yesterday)}
								sub={`${d.active.dailyAverage} a day on average`}
							/>
							<Stat label="Active this week" value={count(d.active.weekly)} />
							<Stat label="Active in 30 days" value={count(d.active.monthly)} />
							<Stat
								label="Stickiness"
								value={pct(d.active.stickiness)}
								hint="Daily average ÷ 30-day actives. 20% or more means a daily habit."
								tone={
									d.active.stickiness !== null && d.active.stickiness >= 0.2
										? "good"
										: undefined
								}
							/>
						</Stats>

						<Panel
							title="Active people per day"
							about="Accounts and guests, last 30 days and today so far."
						>
							<DayBars
								label="Active people per day"
								days={d.days.map((x) => ({
									...x,
									guestsActive: x.active - x.activeAccounts,
								}))}
								series={[
									{
										key: "activeAccounts",
										label: "accounts",
										className: "bg-primary/80",
									},
									{
										key: "guestsActive",
										label: "guests",
										className: "bg-primary/30",
									},
								]}
							/>
						</Panel>

						<Stats label="This week">
							<Stat
								label="Tests"
								value={count(d.week.tests)}
								sub={`${change(d.week.tests, d.week.testsBefore)} on the week before`}
							/>
							<Stat
								label="Races finished"
								value={count(d.week.races)}
								sub={`${change(d.week.races, d.week.racesBefore)} on the week before`}
							/>
							<Stat
								label="New accounts"
								value={count(d.week.signups)}
								sub={`${change(d.week.signups, d.week.signupsBefore)} on the week before`}
							/>
							<Stat
								label="Tests per active person"
								value={
									d.active.weekly
										? (d.week.tests / d.active.weekly).toFixed(1)
										: "—"
								}
								hint="How much each visit is worth."
							/>
						</Stats>

						<div className="grid gap-4 xl:grid-cols-2">
							<Panel title="Tests per day">
								<DayBars
									label="Tests per day"
									days={d.days}
									series={[
										{
											key: "tests",
											label: "tests",
											className: "bg-primary/70",
										},
									]}
								/>
							</Panel>
							<Panel title="New accounts per day">
								<DayBars
									label="New accounts per day"
									days={d.days}
									series={[
										{
											key: "signups",
											label: "accounts",
											className: "bg-success/70",
										},
									]}
								/>
							</Panel>
						</div>

						<Panel title="People">
							<Stats label="People">
								<Stat label="Accounts" value={count(d.people.accounts)} />
								<Stat label="Guests" value={count(d.people.guests)} />
								<Stat
									label="Confirmed email"
									value={pct(d.people.verifiedShare)}
									hint="Only confirmed accounts rank or get email."
								/>
								<Stat
									label="New this week"
									value={count(d.people.newThisWeek)}
									sub={`${count(d.people.newLastWeek)} the week before`}
								/>
							</Stats>
							<Guide>
								growth in actives matters more than growth in accounts. If
								accounts climb but weekly actives don't, people try Keys once
								and leave: see Retention.
							</Guide>
						</Panel>
					</>
				)}
			</Loadable>
		</>
	);
}
