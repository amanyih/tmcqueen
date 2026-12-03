"use client";

import {
	MutationCache,
	QueryCache,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import { useState } from "react";
import { errorReporter, isUnexpected } from "@/lib/telemetry/client";
import { ApiError } from "@/types/api-error";

/** Failures worth a report: hudson's 5xx and bugs, not 4xx or going offline. */
function reportFailure(source: string) {
	return (error: unknown) => {
		if (isUnexpected(error)) void errorReporter.report(error, { source });
	};
}

export const QueryProvider = ({ children }: { children: React.ReactNode }) => {
	const [queryClient] = useState(
		() =>
			new QueryClient({
				queryCache: new QueryCache({ onError: reportFailure("query") }),
				mutationCache: new MutationCache({
					onError: reportFailure("mutation"),
				}),
				defaultOptions: {
					queries: {
						staleTime: 30_000,
						// Don't retry client errors (401/403/404...), only flaky ones.
						retry: (failures, error) =>
							failures < 2 &&
							!(error instanceof ApiError && error.statusCode < 500),
					},
				},
			}),
	);

	return (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
};
