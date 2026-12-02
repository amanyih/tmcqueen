"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Segmented } from "@/features/shared/components/choice";
import { languageInfo } from "@/features/shared/languages";
import type {
	DashboardFilters,
	DashboardRange,
	KindFilter,
} from "../../dashboard-types";
import { KIND_NAMES } from "../../dashboard-types";
import { useDashboard, type Who } from "../../hooks/use-dashboard";
import { ProfileSection } from "../profile-section";
import { ActivityCalendar, HourGrid } from "./activity";
import { ComfortKeyboard } from "./comfort-keyboard";
import { ImprovementCard } from "./improvement";
import { Breakdowns, Fingers, RaceSummary, WeakStrong } from "./insights";
import { Kpis } from "./kpis";
import { Trend } from "./trend";

const RANGES: { value: DashboardRange; label: string; long: string }[] = [
	{ value: "7d", label: "7d", long: "last 7 days" },
	{ value: "30d", label: "30d", long: "last 30 days" },
	{ value: "90d", label: "90d", long: "last 90 days" },
	{ value: "365d", label: "1y", long: "last year" },
	{ value: "all", label: "All", long: "all time" },
];

const KINDS: { value: KindFilter; label: string }[] = [
	{ value: "", label: "All practice" },
	{ value: "ranked", label: "Tests that count for bests" },
	...Object.entries(KIND_NAMES).map(([value, label]) => ({
		value: value as KindFilter,
		label,
	})),
];

function Pick<T extends string>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: T;
	options: { value: T; label: string }[];
	onChange: (value: T) => void;
}) {
	const current = options.find((o) => o.value === value) ?? options[0];
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label={label}
				className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-muted px-3 text-[13px] font-medium transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			>
				{current.label}
				<ChevronDown className="h-3.5 w-3.5 text-subtle" />
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="start"
				className="max-h-80 w-56 overflow-y-auto"
			>
				<DropdownMenuRadioGroup
					value={value}
					onValueChange={(v) => onChange(v as T)}
				>
					{options.map((o) => (
						<DropdownMenuRadioItem key={o.value || "all"} value={o.value}>
							{o.label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/** The data side of a profile: filters, then every metric section. */
export function ProfileDashboard({
	who,
	canDrill,
	racesHref,
}: {
	who: Who;
	canDrill: boolean;
	racesHref: string;
}) {
	const [filters, setFilters] = useState<DashboardFilters>({
		range: "30d",
		language: "",
		kind: "",
		keysLanguage: "",
	});
	const set = (update: Partial<DashboardFilters>) =>
		setFilters((f) => ({ ...f, ...update }));
	const query = useDashboard(who, filters);
	const data = query.data;

	if (query.error) {
		return (
			<p className="rounded-2xl border p-6 text-sm text-muted-foreground">
				Couldn&apos;t load these stats: {query.error.message}
			</p>
		);
	}
	if (!data) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-10 w-full" />
				<Skeleton className="h-28 w-full" />
				<Skeleton className="h-80 w-full" />
			</div>
		);
	}

	const practiced = data.breakdowns.byLanguage.map((l) => l.language);
	const languageOptions = [
		{ value: "", label: "All languages" },
		...[
			...new Set([
				...practiced,
				...(filters.language ? [filters.language] : []),
			]),
		].map((id) => ({ value: id, label: languageInfo(id).name })),
	];
	const rangeLabel = RANGES.find((r) => r.value === filters.range)?.long ?? "";

	return (
		<div className="space-y-4" aria-busy={query.isFetching}>
			<div className="flex flex-wrap items-center gap-2">
				<Segmented
					label="Time range"
					value={filters.range}
					options={RANGES.map(({ value, label }) => ({ value, label }))}
					onChange={(range) => set({ range })}
				/>
				<Pick
					label="Language"
					value={filters.language}
					options={languageOptions}
					onChange={(language) => set({ language })}
				/>
				<Pick
					label="Practice"
					value={filters.kind}
					options={KINDS}
					onChange={(kind) => set({ kind })}
				/>
			</div>

			<Kpis data={data} rangeLabel={rangeLabel} />

			<ProfileSection title={`Speed · ${rangeLabel}`}>
				<Trend data={data} />
			</ProfileSection>

			<ImprovementCard />

			<ProfileSection
				title={`Keyboard · ${languageInfo(data.keys.language).name}`}
				action={
					data.keys.languages.length > 1 ? (
						<Pick
							label="Keyboard language"
							value={data.keys.language}
							options={data.keys.languages.map((id) => ({
								value: id,
								label: languageInfo(id).name,
							}))}
							onChange={(keysLanguage) => set({ keysLanguage })}
						/>
					) : undefined
				}
			>
				{data.keys.rows.length ? (
					<ComfortKeyboard
						rows={data.keys.rows}
						language={data.keys.language}
					/>
				) : (
					<p className="text-sm text-muted-foreground">
						Key stats start with the next saved test.
					</p>
				)}
			</ProfileSection>

			<div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
				<ProfileSection title="Weak & strong">
					<WeakStrong data={data} canDrill={canDrill} />
				</ProfileSection>
				<ProfileSection title="Fingers & hands">
					<Fingers data={data} />
				</ProfileSection>
			</div>

			<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
				<ProfileSection title="Activity">
					<ActivityCalendar data={data} />
				</ProfileSection>
				<ProfileSection title="When you type">
					<HourGrid data={data} />
				</ProfileSection>
			</div>

			<ProfileSection title={`Breakdowns · ${rangeLabel}`}>
				<Breakdowns data={data} />
			</ProfileSection>

			<ProfileSection title="Races">
				<RaceSummary data={data} racesHref={racesHref} />
			</ProfileSection>
		</div>
	);
}
