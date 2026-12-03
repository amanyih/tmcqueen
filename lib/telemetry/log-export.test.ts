import { SeverityNumber, trace } from "@opentelemetry/api";
import { describe, expect, it } from "vitest";
import { toLogRecord } from "./log-export";

const TRACE = "0af7651916cd43dd8448eb211c80319c";
const SPAN = "b7ad6b7169203331";

describe("toLogRecord", () => {
	it.each([
		[20, SeverityNumber.DEBUG, "DEBUG"],
		[30, SeverityNumber.INFO, "INFO"],
		[40, SeverityNumber.WARN, "WARN"],
		[50, SeverityNumber.ERROR, "ERROR"],
		[60, SeverityNumber.FATAL, "FATAL"],
	])("maps pino level %i to %s", (level, number, text) => {
		expect(toLogRecord({ level, msg: "m" })).toMatchObject({
			severityNumber: number,
			severityText: text,
		});
	});

	it("keeps the message, time and fields, not the process and host", () => {
		const record = toLogRecord({
			level: 30,
			time: 1700000000000,
			msg: "mail not sent",
			pid: 1,
			hostname: "box",
			subject: "Verify",
			route: { path: "/x" },
		});
		expect(record).toMatchObject({
			timestamp: 1700000000000,
			body: "mail not sent",
			attributes: { subject: "Verify", route: '{"path":"/x"}' },
		});
		expect(record.attributes).not.toHaveProperty("pid");
		expect(record.attributes).not.toHaveProperty("hostname");
	});

	it("records an error as exception attributes", () => {
		const record = toLogRecord({
			level: 50,
			msg: "failed",
			err: { type: "TypeError", message: "x is undefined", stack: "at y" },
		});
		expect(record.attributes).toMatchObject({
			"exception.type": "TypeError",
			"exception.message": "x is undefined",
			"exception.stacktrace": "at y",
		});
	});

	it("ties the record to the line's trace", () => {
		const record = toLogRecord({
			msg: "m",
			trace_id: TRACE,
			span_id: SPAN,
			trace_flags: "01",
		});
		expect(
			record.context && trace.getSpanContext(record.context),
		).toMatchObject({
			traceId: TRACE,
			spanId: SPAN,
			traceFlags: 1,
		});
	});

	it("has no trace context for a line written outside a span", () => {
		expect(toLogRecord({ msg: "m" }).context).toBeUndefined();
	});
});
