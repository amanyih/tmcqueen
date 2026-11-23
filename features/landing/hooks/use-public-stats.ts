import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";

export type PublicStats = {
	racers: number;
	testsCompleted: number;
	racesFinished: number;
	topWpm: number;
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
	});
