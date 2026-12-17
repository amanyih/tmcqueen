"use client";

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";
import { count, pct } from "./format";
import type { Practice } from "./types";
import {
	AdminHeader,
	Guide,
	Loadable,
	Panel,
	ShareBars,
	Stat,
	Stats,
} from "./ui";

const KIND_LABEL: Record<string, string> = {
	free: "Typing test",
	adaptive: "Smart practice",
	drill: "Drills",
	lesson: "Lessons",
	text: "Own text",
	daily: "Daily challenge",
	custom: "Custom",
};

const modeLabel = (m: string) => {
	const [mode, n] = m.split(" ");
	return mode === "TIME" ? `${n} seconds` : mode === "WORDS" ? `${n} words` : m;
};

export function PracticeView() {
	const query = useQuery({
		queryKey: ["admin", "practice"],
		queryFn: () => get<Practice>("/admin/practice"),
		retry: false,
	});
	return (
		<>
			<AdminHeader title="Practice">
				Saved tests from the last 30 days. Mixes leave out anything fewer than
				five people used, so shares may not add up to 100%.
			</AdminHeader>
			<Loadable query={query}>
				{(d) => (
					<>
						<Stats label="Last 30 days">
							<Stat
								label="Tests"
								value={count(d.tests)}
								sub={`by ${count(d.people)} people`}
							/>
							<Stat
								label="Hours typed"
								value={d.hoursTyped.toLocaleString("en-US")}
							/>
							<Stat
								label="Typical speed"
								value={d.medianWpm === null ? "—" : `${d.medianWpm} wpm`}
								sub={
									d.medianAccuracy === null
										? undefined
										: `${d.medianAccuracy}% accuracy (median)`
								}
							/>
							<Stat
								label="Flagged"
								value={pct(d.flaggedShare, 1)}
								hint="Kept off boards by the anti-cheat checks."
								tone={
									d.flaggedShare !== null && d.flaggedShare > 0.02
										? "warn"
										: undefined
								}
							/>
						</Stats>

						<Panel title="Speed spread" about="Unflagged tests by speed.">
							<ShareBars
								label="Tests by speed"
								rows={d.speed.map((b) => ({
									label:
										b.to === null ? `${b.from}+ wpm` : `${b.from}–${b.to} wpm`,
									value: b.tests,
									text: count(b.tests),
								}))}
							/>
							<Guide>
								most typists sit at 30–70 wpm. A bulge at the slow end means
								beginners are finding Keys, so lessons and Smart practice matter
								more than leaderboards.
							</Guide>
						</Panel>

						<div className="grid gap-4 xl:grid-cols-3">
							<Panel title="What people practise">
								<ShareBars
									label="Tests by kind"
									outOf={1}
									rows={d.kinds.map((k) => ({
										label: KIND_LABEL[k.label] ?? k.label,
										value: k.share,
										text: pct(k.share),
									}))}
								/>
							</Panel>
							<Panel title="Test lengths">
								<ShareBars
									label="Tests by length"
									outOf={1}
									rows={d.modes.map((k) => ({
										label: modeLabel(k.label),
										value: k.share,
										text: pct(k.share),
									}))}
								/>
							</Panel>
							<Panel title="Languages">
								<ShareBars
									label="Tests by language"
									outOf={1}
									rows={d.languages.map((k) => ({
										label: k.label.charAt(0).toUpperCase() + k.label.slice(1),
										value: k.share,
										text: pct(k.share),
									}))}
								/>
							</Panel>
						</div>

						<div className="grid gap-4 xl:grid-cols-2">
							<Panel title="Extras">
								<Stats label="Extras">
									<Stat
										label="With punctuation"
										value={pct(d.punctuationShare)}
									/>
									<Stat label="With numbers" value={pct(d.numbersShare)} />
								</Stats>
							</Panel>
							<Panel
								title="Why tests were flagged"
								about="Flagged tests are kept but never ranked."
							>
								{d.flagReasons.length ? (
									<ShareBars
										label="Flag reasons"
										rows={d.flagReasons.map((r) => ({
											label: r.reason.replaceAll("_", " "),
											value: r.tests,
											text: count(r.tests),
										}))}
									/>
								) : (
									<p className="text-xs text-muted-foreground">
										Nothing flagged in the last 30 days.
									</p>
								)}
								<Guide>
									a few percent is normal (pasted text, stuck keys). A jump in
									one reason after a release usually means a false positive, not
									a wave of cheating.
								</Guide>
							</Panel>
						</div>
					</>
				)}
			</Loadable>
		</>
	);
}
