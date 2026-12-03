/**
 * Ships log lines over OTLP next to stdout, each tied to its trace (the
 * logger stamps trace_id/span_id on every line it writes inside a span).
 */
import { Writable } from "node:stream";
import {
	isSpanContextValid,
	type LogRecord,
	logs,
	ROOT_CONTEXT,
	SeverityNumber,
	TraceFlags,
	trace,
} from "@opentelemetry/api";

const SEVERITY: Record<number, [SeverityNumber, string]> = {
	10: [SeverityNumber.TRACE, "TRACE"],
	20: [SeverityNumber.DEBUG, "DEBUG"],
	30: [SeverityNumber.INFO, "INFO"],
	40: [SeverityNumber.WARN, "WARN"],
	50: [SeverityNumber.ERROR, "ERROR"],
	60: [SeverityNumber.FATAL, "FATAL"],
};

type Line = Record<string, unknown> & {
	level?: number;
	time?: number;
	msg?: string;
	trace_id?: string;
	span_id?: string;
	trace_flags?: string;
	err?: { type?: string; message?: string; stack?: string };
};

export function toLogRecord(line: Line): LogRecord {
	const {
		level = 30,
		time = Date.now(),
		msg,
		trace_id,
		span_id,
		trace_flags,
		err,
		// Process and host are on the telemetry resource already.
		pid: _pid,
		hostname: _hostname,
		...rest
	} = line;
	const [severityNumber, severityText] = SEVERITY[level] ?? [
		SeverityNumber.UNSPECIFIED,
		String(level),
	];
	const attributes: NonNullable<LogRecord["attributes"]> = {};
	for (const [key, value] of Object.entries(rest)) {
		attributes[key] =
			value !== null && typeof value === "object"
				? JSON.stringify(value)
				: (value as string | number | boolean | undefined);
	}
	if (err) {
		if (err.type) attributes["exception.type"] = err.type;
		if (err.message) attributes["exception.message"] = err.message;
		if (err.stack) attributes["exception.stacktrace"] = err.stack;
	}
	const spanContext = {
		traceId: trace_id ?? "",
		spanId: span_id ?? "",
		traceFlags: trace_flags
			? Number.parseInt(trace_flags, 16)
			: TraceFlags.NONE,
	};
	return {
		timestamp: time,
		severityNumber,
		severityText,
		body: msg,
		attributes,
		...(isSpanContextValid(spanContext)
			? { context: trace.setSpanContext(ROOT_CONTEXT, spanContext) }
			: {}),
	};
}

/** A pino destination that sends each line to the global LoggerProvider. */
export function otelLogStream() {
	return new Writable({
		write(chunk, _encoding, done) {
			// Looked up per write: the provider may be registered after the
			// logger is created.
			const logger = logs.getLogger("tmcqueen");
			for (const text of String(chunk).split("\n")) {
				if (!text) continue;
				try {
					logger.emit(toLogRecord(JSON.parse(text)));
				} catch {
					// Not JSON (shouldn't happen): it is still on stdout.
				}
			}
			done();
		},
	});
}
