"use client";

import { useFeedback } from "@/features/feedback/feedback-dialog";
import { StatusPage } from "@/features/shared/components/status-page";
import { useErrorReference } from "@/lib/telemetry/use-error-reference";

/** Something on a page broke; the navbar and footer around it still work. */
export default function PageError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	const showFeedback = useFeedback((s) => s.show);
	const reference = useErrorReference(error, "page");
	return (
		<StatusPage
			code={reference ? `Error ${reference}` : "Error"}
			title="This page hit a problem"
			actions={[
				{ label: "Try again", onClick: reset, primary: true },
				{ label: "Take a typing test", href: "/typing/practice" },
				{ label: "Report this problem", onClick: () => showFeedback("bug") },
			]}
		>
			It isn&apos;t something you did. Trying again usually works; if it keeps
			happening, come back in a little while.
		</StatusPage>
	);
}
