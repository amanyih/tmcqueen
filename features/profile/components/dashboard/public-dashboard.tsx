"use client";

import { useQuery } from "@tanstack/react-query";
import { Flame, Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { languageInfo } from "@/features/shared/languages";
import { get } from "@/lib/api-client";
import type { Dashboard } from "../../dashboard-types";
import { formatDuration, testLabel } from "../../format";
import { tzOffset } from "../../hooks/use-dashboard";
import { ProfileSection } from "../profile-section";
import { ActivityCalendar } from "./activity";
import { RaceSummary } from "./insights";

export type PublicDashboardData = {
	kpis: {
		bestWpm: number | null;
		avg30: number | null;
		tests: number;
		timeMs: number;
		currentStreak: number;
		longestStreak: number;
		activeDays: number;
	};
	bests: {
		mode: "TIME" | "WORDS";
		submode: number;
		language: string;
		wpm: number;
		accuracy: number;
		at: string;
	}[];
	calendar: Dashboard["calendar"];
	races: Dashboard["races"];
};

function Tile({
	label,
	value,
	sub,
}: {
	label: string;
	value: React.ReactNode;
	sub?: string;
}) {
	return (
		<div className="rounded-2xl border bg-card p-4">
			<dt className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</dt>
			<dd className="mt-1 font-mono text-2xl tabular-nums">{value}</dd>
			{sub && <dd className="mt-1 text-xs text-muted-foreground">{sub}</dd>}
		</div>
	);
}

/**
 * What anyone can see of a profile: headline numbers, personal bests,
 * activity and races. Detailed typing data stays private to its owner.
 */
export function PublicDashboard({ handle }: { handle: string }) {
	const query = useQuery({
		queryKey: ["public-dashboard", handle],
		queryFn: () =>
			get<PublicDashboardData>(
				`/dashboard/user/${encodeURIComponent(handle)}?tz=${tzOffset()}`,
			),
	});
	const d = query.data;
	if (query.error) {
		return (
			<p className="text-sm text-muted-foreground">
				These stats aren&apos;t available.
			</p>
		);
	}
	if (!d) return <Skeleton className="h-96 w-full rounded-2xl" />;
	const k = d.kpis;
	return (
		<div className="space-y-4">
			<dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
				<Tile
					label="best speed"
					value={k.bestWpm === null ? "–" : Math.round(k.bestWpm)}
					sub="wpm, typing tests"
				/>
				<Tile
					label="30-day average"
					value={k.avg30 === null ? "–" : Math.round(k.avg30)}
					sub="wpm"
				/>
				<Tile
					label="practice"
					value={k.tests}
					sub={`${formatDuration(k.timeMs)} typing`}
				/>
				<Tile
					label="streak"
					value={
						<span className="inline-flex items-center gap-1.5">
							<Flame
								className={
									k.currentStreak
										? "h-5 w-5 text-primary"
										: "h-5 w-5 text-subtle"
								}
								aria-hidden
							/>
							{k.currentStreak}
						</span>
					}
					sub={`Longest ${k.longestStreak} · ${k.activeDays} active days`}
				/>
			</dl>

			<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
				<ProfileSection title="Personal bests">
					{d.bests.length ? (
						<table className="w-full text-sm">
							<caption className="sr-only">Personal bests</caption>
							<thead className="text-left text-xs text-muted-foreground">
								<tr>
									<th scope="col" className="pb-1.5 font-normal">
										Test
									</th>
									<th scope="col" className="pb-1.5 font-normal">
										Language
									</th>
									<th scope="col" className="pb-1.5 text-right font-normal">
										WPM
									</th>
									<th scope="col" className="pb-1.5 text-right font-normal">
										Acc
									</th>
								</tr>
							</thead>
							<tbody>
								{d.bests.map((b) => (
									<tr
										key={`${b.mode}${b.submode}${b.language}`}
										className="border-t"
									>
										<td className="py-1.5">{testLabel(b.mode, b.submode)}</td>
										<td className="py-1.5 text-muted-foreground">
											{languageInfo(b.language).name}
										</td>
										<td className="py-1.5 text-right font-mono tabular-nums">
											{Math.round(b.wpm)}
										</td>
										<td className="py-1.5 text-right font-mono tabular-nums text-muted-foreground">
											{Math.round(b.accuracy)}%
										</td>
									</tr>
								))}
							</tbody>
						</table>
					) : (
						<p className="text-sm text-muted-foreground">
							No typing tests yet.
						</p>
					)}
				</ProfileSection>
				<ProfileSection title="Activity">
					<ActivityCalendar data={d as unknown as Dashboard} />
				</ProfileSection>
			</div>

			<ProfileSection title="Races">
				<RaceSummary data={d as unknown as Dashboard} racesHref="" />
			</ProfileSection>

			<p className="flex items-center gap-2 text-xs text-muted-foreground">
				<Lock className="h-3.5 w-3.5" />
				Keyboard stats, typing habits and full history are only visible to their
				owner.
			</p>
		</div>
	);
}
