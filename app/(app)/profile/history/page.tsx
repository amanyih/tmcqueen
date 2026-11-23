"use client";

import { Suspense } from "react";
import { HistoryView } from "@/features/profile/components/history-view";

export default function MyHistoryPage() {
	return (
		<Suspense fallback={null}>
			<HistoryView who="me" title="Your history" backHref="/profile" />
		</Suspense>
	);
}
