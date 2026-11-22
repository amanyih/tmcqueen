"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";
import type {
	Dashboard,
	DashboardFilters,
	HistoryRow,
	Page,
	RaceRow,
} from "../dashboard-types";

/** "me" (signed in) or a public @username / id. */
export type Who = "me" | { handle: string };

const base = (who: Who) =>
	who === "me"
		? "/dashboard/me"
		: `/dashboard/user/${encodeURIComponent(who.handle)}`;

const query = (params: Record<string, string | number | undefined>) => {
	const q = new URLSearchParams();
	for (const [k, v] of Object.entries(params)) {
		if (v !== undefined && v !== "") q.set(k, String(v));
	}
	return q.toString();
};

/** Minutes to add to UTC for local time. */
export const tzOffset = () => -new Date().getTimezoneOffset();

export function useDashboard(who: Who, filters: DashboardFilters) {
	return useQuery({
		queryKey: ["dashboard", who === "me" ? "me" : who.handle, filters],
		queryFn: () =>
			get<Dashboard>(`${base(who)}?${query({ ...filters, tz: tzOffset() })}`),
		placeholderData: keepPreviousData,
	});
}

export type HistoryFilters = {
	page: number;
	limit: number;
	kind?: string;
	mode?: string;
	submode?: number;
	language?: string;
	from?: string;
	to?: string;
	sort: "date" | "wpm" | "accuracy" | "duration";
	order: "asc" | "desc";
};

export function useHistory(who: Who, filters: HistoryFilters) {
	return useQuery({
		queryKey: ["history", who === "me" ? "me" : who.handle, filters],
		queryFn: () =>
			get<Page<HistoryRow>>(`${base(who)}/history?${query(filters)}`),
		placeholderData: keepPreviousData,
	});
}

export function useRaceHistory(who: Who, page: number, limit = 25) {
	return useQuery({
		queryKey: ["race-history", who === "me" ? "me" : who.handle, page, limit],
		queryFn: () =>
			get<Page<RaceRow>>(`${base(who)}/races?${query({ page, limit })}`),
		placeholderData: keepPreviousData,
	});
}
