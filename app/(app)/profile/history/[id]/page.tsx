"use client";

import { useQuery } from "@tanstack/react-query";
import { Share2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PracticeResults } from "@/features/practice/components/results/practice-results";
import { KIND_NAMES } from "@/features/profile/dashboard-types";
import {
	metricsFromResult,
	type ResultDetail,
} from "@/features/profile/lib/metrics-from-result";
import { resultCardImage } from "@/features/share/card-urls";
import { ShareDialog } from "@/features/share/share-dialog";
import { get, post } from "@/lib/api-client";

/** One saved test, shown as its lap report. */
export default function ResultDetailPage() {
	const { id } = useParams<{ id: string }>();
	const result = useQuery({
		queryKey: ["result", id],
		queryFn: () => get<ResultDetail>(`/result/${id}`),
	});
	const r = result.data;
	const [sharing, setSharing] = useState(false);
	// Sharing makes the result public at /result/:id.
	const share = useCallback(async () => {
		await post(`/result/${id}/share`, {});
		return {
			url: `${window.location.origin}/result/${id}`,
			image: resultCardImage(id),
		};
	}, [id]);
	return (
		<main className="container flex-grow space-y-5 py-6 md:py-8">
			<div className="flex items-center justify-between gap-3">
				<Link
					href="/profile/history"
					className="text-sm text-muted-foreground hover:text-foreground"
				>
					← History
				</Link>
				{r && (
					<>
						<Button size="sm" onClick={() => setSharing(true)}>
							<Share2 className="mr-2 h-4 w-4" /> Share
						</Button>
						<ShareDialog
							open={sharing}
							onOpenChange={setSharing}
							title="Share this result"
							description="Anyone with the link sees this lap report; its preview is your card."
							prepare={share}
							text={`I typed ${Math.round(r.wpm)} wpm on Keys. Can you beat it?`}
							target="test"
							fileName={`keys-${Math.round(r.wpm)}wpm.png`}
						/>
					</>
				)}
			</div>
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
