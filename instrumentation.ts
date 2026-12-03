import type { Instrumentation } from "next";

/** Runs once when the server starts, before any request. */
export async function register() {
	if (process.env.NEXT_RUNTIME !== "nodejs") return;
	const { startTelemetry } = await import("@/lib/telemetry/sdk");
	const { initErrorReporting } = await import("@/lib/telemetry/errors");
	initErrorReporting();
	startTelemetry();
}

/** Render, route handler and server action failures. */
export const onRequestError: Instrumentation.onRequestError = async (
	error,
	request,
	context,
) => {
	if (process.env.NEXT_RUNTIME !== "nodejs") return;
	const { reportRequestError } = await import("@/lib/telemetry/request-error");
	reportRequestError(error, request, context);
};
