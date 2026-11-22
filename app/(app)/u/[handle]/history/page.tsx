"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { HistoryView } from "@/features/profile/components/history-view";

export default function PublicHistoryPage() {
	const { handle } = useParams<{ handle: string }>();
	const key = decodeURIComponent(handle).replace(/^@/, "");
	return (
		<Suspense fallback={null}>
			<HistoryView
				who={{ handle: key }}
				title={`@${key} · history`}
				backHref={`/u/${key}`}
			/>
		</Suspense>
	);
}
