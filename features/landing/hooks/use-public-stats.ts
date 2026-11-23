import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";

export type PublicStats = {
	racers: number;
	testsCompleted: number;
	racesFinished: number;
	topWpm: number;
	live: { racing: number; open: number; racersOnline: number };
	testsToday: number;
	wordsTyped: number;
	fastestToday: {
		userId: string;
		username: string;
		displayName: string;
		wpm: number;
	} | null;
	avgAccuracyToday: number;
	recentPbs: {
		userId: string;
		username: string;
		displayName: string;
		wpm: number;
		at: string;
	}[];
	testsPerHour: number[];
	languages: number;
	podium: {
		userId: string;
		username?: string;
		displayName: string;
		avatar: string;
		wpm: number;
	}[];
};

export const usePublicStats = () =>
	useQuery({
		queryKey: ["stats", "public"],
		queryFn: () => get<PublicStats>("/stats/public"),
		refetchInterval: 15_000,
	});
