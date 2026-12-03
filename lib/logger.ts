/**
 * The site server's logger: one JSON object per line on stdout (and over
 * OTLP when telemetry is on), each stamped with the active trace. Server
 * code only.
 */
import { isSpanContextValid, trace } from "@opentelemetry/api";
import pino, { type DestinationStream, type Level } from "pino";
import { otelLogStream } from "./telemetry/log-export";
import { logExportEnabled } from "./telemetry/settings";

export const LOG_LEVELS: Level[] = [
	"fatal",
	"error",
	"warn",
	"info",
	"debug",
	"trace",
];

/** Never logged, wherever they appear. */
export const REDACT_PATHS = [
	"password",
	"*.password",
	"token",
	"*.token",
	"email",
	"*.email",
	"authorization",
	"*.authorization",
	"cookie",
	"*.cookie",
	"headers",
	"*.headers",
];

/** trace_id/span_id of the span in progress, for jumping to the trace. */
export function traceFields() {
	const context = trace.getActiveSpan()?.spanContext();
	if (!context || !isSpanContextValid(context)) return {};
	return {
		trace_id: context.traceId,
		span_id: context.spanId,
		trace_flags: `0${context.traceFlags.toString(16)}`,
	};
}

type Env = Record<string, string | undefined>;

export function createLogger(
	options: { env?: Env; stream?: DestinationStream } = {},
) {
	const env = options.env ?? process.env;
	const level = LOG_LEVELS.includes(env.LOG_LEVEL as Level)
		? (env.LOG_LEVEL as Level)
		: "info";
	const out = options.stream ?? pino.destination({ dest: 1, sync: false });
	const destination = logExportEnabled(env)
		? pino.multistream([
				{ stream: out, level },
				{ stream: otelLogStream(), level },
			])
		: out;
	return pino(
		{
			level,
			base: { service: "tmcqueen" },
			redact: { paths: REDACT_PATHS, censor: "[redacted]" },
			mixin: traceFields,
		},
		destination,
	);
}

export const logger = createLogger();
