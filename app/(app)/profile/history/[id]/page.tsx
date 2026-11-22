"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { PracticeResults } from "@/features/practice/components/results/practice-results";
import { KIND_NAMES } from "@/features/profile/dashboard-types";
import {
	metricsFromResult,
	type ResultDetail,
} from "@/features/profile/lib/metrics-from-result";
import { get } from "@/lib/api-client";

/** One saved test, shown as its lap report. */
export default function ResultDetailPage() {
	const { id } = useParams<{ id: string }>();
	const result = useQuery({
		queryKey: ["result", id],
		queryFn: () => get<ResultDetail>(`/result/${id}`),
	});
	const r = result.data;
	return (
		<main className="container flex-grow space-y-5 py-6 md:py-8">
			<Link
				href="/profile/history"
				className="text-sm text-muted-foreground hover:text-foreground"
			>
				← History
			</Link>
			{result.error ? (
				<p className="text-muted-foreground">This result could not be found.</p>
			) : !r ? (
				<Skeleton className="h-[36rem] w-full rounded-2xl" />
			) : (
				<PracticeResults
					metrics={metricsFromResult(r)}
					test={{
						mode: r.mode === "TIME" ? "time" : "words",
						subMode: r.submode,
						language: r.testLanguage,
						punctuation: r.punctuation,
						numbers: r.numbers,
						kind: r.kind === "free" ? undefined : KIND_NAMES[r.kind],
					}}
					save="saved"
					saved={{
						date: new Date(r.createdAt).toLocaleString(undefined, {
							dateStyle: "medium",
							timeStyle: "short",
						}),
					}}
				/>
			)}
		</main>
	);
}
