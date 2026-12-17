"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { notificationKind } from "@/features/shared/lib/notification-kinds";
import { get } from "@/lib/api-client";
import { bytes, count, duration, pct, people } from "./format";
import type { System } from "./types";
import { AdminHeader, Guide, Loadable, Panel, Stat, Stats } from "./ui";

export function SystemView() {
	const query = useQuery({
		queryKey: ["admin", "system"],
		queryFn: () => get<System>("/admin/system"),
		retry: false,
	});
	return (
		<>
			<AdminHeader title="System">
				The server, its storage and what it sends. For errors and response
				times, use the monitoring dashboards; this page only covers what the app
				itself knows.
			</AdminHeader>
			<Loadable query={query}>
				{(d) => (
					<>
						<Stats label="Server">
							<Stat
								label="Up for"
								value={duration(d.server.uptimeSeconds)}
								sub={
									d.server.version
										? `version ${d.server.version}`
										: d.server.node
								}
							/>
							<Stat label="Database" value={bytes(d.database.bytes)} />
							<Stat label="Races open now" value={count(d.openRaces)} />
							<Stat
								label="Email"
								value={d.server.email ? "On" : "Off"}
								hint={
									d.server.email
										? "Streak reminders and account mail are sent."
										: "No SMTP_HOST: email is only logged."
								}
								tone={d.server.email ? "good" : "warn"}
							/>
						</Stats>

						<div className="grid gap-4 xl:grid-cols-2">
							<Panel
								title="Biggest tables"
								about="Approximate rows (from Postgres statistics) and size on disk."
							>
								<table className="w-full text-sm">
									<caption className="sr-only">Biggest tables</caption>
									<thead className="text-left text-xs text-muted-foreground">
										<tr>
											<th scope="col" className="py-1 font-normal">
												Table
											</th>
											<th scope="col" className="py-1 text-right font-normal">
												Rows
											</th>
											<th scope="col" className="py-1 text-right font-normal">
												Size
											</th>
										</tr>
									</thead>
									<tbody>
										{d.database.tables.map((t) => (
											<tr key={t.name} className="border-t">
												<th
													scope="row"
													className="py-1 text-left font-mono text-xs font-normal"
												>
													{t.name}
												</th>
												<td className="py-1 text-right font-mono tabular-nums">
													{count(t.rows)}
												</td>
												<td className="py-1 text-right font-mono tabular-nums">
													{bytes(t.bytes)}
												</td>
											</tr>
										))}
									</tbody>
								</table>
								<Guide>
									Result grows fastest (one row per test, with its key timings).
									Check backups keep up as it grows.
								</Guide>
							</Panel>

							<Panel
								title="Notifications this week"
								about="Sent, and the share opened. Shares of fewer than five show <5."
							>
								{d.notifications.length ? (
									<table className="w-full text-sm">
										<caption className="sr-only">
											Notifications this week
										</caption>
										<thead className="text-left text-xs text-muted-foreground">
											<tr>
												<th scope="col" className="py-1 font-normal">
													Kind
												</th>
												<th scope="col" className="py-1 text-right font-normal">
													Sent
												</th>
												<th scope="col" className="py-1 text-right font-normal">
													Read
												</th>
											</tr>
										</thead>
										<tbody>
											{d.notifications.map((n) => (
												<tr key={n.kind} className="border-t">
													<th
														scope="row"
														className="py-1 text-left font-normal"
													>
														{notificationKind(n.kind).label}
													</th>
													<td className="py-1 text-right font-mono tabular-nums">
														{count(n.sent)}
													</td>
													<td className="py-1 text-right font-mono tabular-nums">
														{pct(n.readShare)}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								) : (
									<p className="text-xs text-muted-foreground">
										Nothing sent this week.
									</p>
								)}
								<Guide>
									a kind that's rarely read is noise; consider dropping it or
									folding it into another.
								</Guide>
							</Panel>
						</div>

						<div className="grid gap-4 xl:grid-cols-3">
							<Panel title="Schedules (UTC)">
								<dl className="space-y-1.5 text-sm">
									<div className="flex justify-between gap-3">
										<dt className="text-muted-foreground">Streak reminders</dt>
										<dd className="font-mono">
											{String(d.schedule.streakReminderHour).padStart(2, "0")}
											:00
										</dd>
									</div>
									<div className="flex justify-between gap-3">
										<dt className="text-muted-foreground">Daily Grand Prix</dt>
										<dd className="font-mono">{d.schedule.grandPrix}</dd>
									</div>
									<div className="flex justify-between gap-3">
										<dt className="text-muted-foreground">
											Key stats half-life
										</dt>
										<dd className="font-mono">
											{d.schedule.keyStatHalfLifeDays} days
										</dd>
									</div>
								</dl>
							</Panel>
							<Panel title="Browser extension">
								<dl className="space-y-1.5 text-sm">
									<div className="flex justify-between gap-3">
										<dt className="text-muted-foreground">Linked browsers</dt>
										<dd className="font-mono">{count(d.extension.browsers)}</dd>
									</div>
									<div className="flex justify-between gap-3">
										<dt className="text-muted-foreground">Accounts</dt>
										<dd className="font-mono">
											{people(d.extension.accounts)}
										</dd>
									</div>
									<div className="flex justify-between gap-3">
										<dt className="text-muted-foreground">Tests this week</dt>
										<dd className="font-mono">
											{count(d.extension.resultsThisWeek)}
										</dd>
									</div>
								</dl>
							</Panel>
							<Panel title="Feedback">
								<p className="text-sm">
									<span className="font-mono text-2xl tabular-nums">
										{count(d.feedback.open)}
									</span>{" "}
									new, {count(d.feedback.thisWeek)} this week.
								</p>
								<Link
									href="/admin/feedback"
									className="mt-2 inline-block text-sm underline underline-offset-2"
								>
									Open the inbox
								</Link>
							</Panel>
						</div>
					</>
				)}
			</Loadable>
		</>
	);
}
