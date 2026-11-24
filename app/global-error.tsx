"use client";

import "./globals.css";
import { StatusPage } from "@/features/shared/components/status-page";

/** The whole app failed to render (the root layout included). */
export default function GlobalError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	return (
		<html lang="en">
			<body className="flex min-h-screen flex-col bg-background text-foreground">
				<StatusPage
					code={error.digest ? `Error ${error.digest}` : "Error"}
					title="Keys couldn't load"
					actions={[
						{ label: "Try again", onClick: reset, primary: true },
						{ label: "Home", href: "/" },
					]}
				>
					Something went wrong on our side. Trying again usually works.
				</StatusPage>
			</body>
		</html>
	);
}
