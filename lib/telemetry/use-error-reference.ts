"use client";

import { useEffect, useState } from "react";
import { errorReporter } from "./client";

/**
 * Reports the error (once) and gives back the reference to show: the
 * report's id, or the server's digest when the server reported it.
 */
export function useErrorReference(
	error: Error & { digest?: string },
	source: string,
) {
	const [reference, setReference] = useState(error.digest);
	useEffect(() => {
		let current = true;
		void errorReporter
			.report(error, { source, digest: error.digest })
			.then((ref) => {
				if (current) setReference(ref);
			});
		return () => {
			current = false;
		};
	}, [error, source]);
	return reference;
}
