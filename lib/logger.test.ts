import { afterAll, describe, expect, it } from "vitest";
import { inMemoryLogs, inMemoryTracing } from "@/tests/unit/otel";
import { createLogger, traceFields } from "./logger";

/** A destination that keeps each line, parsed. */
function capture() {
	const lines: Record<string, unknown>[] = [];
	return {
		lines,
		stream: {
			write(chunk: string) {
				for (const text of chunk.split("\n")) {
					if (text) lines.push(JSON.parse(text));
				}
			},
		},
	};
}

const OFF = {};

describe("logger", () => {
	const tracing = inMemoryTracing();

	it("writes one JSON object per line, named for the service", () => {
		const { lines, stream } = capture();
		createLogger({ env: OFF, stream }).info(
			{ status: 502 },
			"guest claim failed",
		);
		expect(lines).toEqual([
			expect.objectContaining({
				level: 30,
				msg: "guest claim failed",
				service: "tmcqueen",
				status: 502,
				time: expect.any(Number),
			}),
		]);
	});

	it("logs at LOG_LEVEL, info by default", () => {
		const quiet = capture();
		const log = createLogger({
			env: { LOG_LEVEL: "warn" },
			stream: quiet.stream,
		});
		log.info("not this");
		log.warn("this");
		expect(quiet.lines.map((l) => l.msg)).toEqual(["this"]);

		const usual = capture();
		const fallback = createLogger({
			env: { LOG_LEVEL: "loud" },
			stream: usual.stream,
		});
		fallback.debug("not this");
		fallback.info("this");
		expect(usual.lines.map((l) => l.msg)).toEqual(["this"]);
	});

	it("never writes secrets or addresses", () => {
		const { lines, stream } = capture();
		createLogger({ env: OFF, stream }).warn(
			{
				email: "x",
				user: { email: "x", id: "u1", password: "p" },
				token: "t",
				body: { token: "t" },
				headers: { authorization: "Bearer t" },
				req: { cookie: "session=1" },
			},
			"sign-in failed",
		);
		const line = lines[0];
		expect(JSON.stringify(line)).not.toMatch(/"x"|"p"|"t"|Bearer|session=1/);
		expect(line).toMatchObject({
			email: "[redacted]",
			user: { id: "u1", email: "[redacted]", password: "[redacted]" },
			token: "[redacted]",
			headers: "[redacted]",
		});
	});

	it("stamps lines written inside a span with its trace", () => {
		const { lines, stream } = capture();
		const log = createLogger({ env: OFF, stream });
		tracing.tracer.startActiveSpan("GET /result/[id]", (span) => {
			log.info("inside");
			span.end();
			const { traceId, spanId } = span.spanContext();
			expect(lines[0]).toMatchObject({
				trace_id: traceId,
				span_id: spanId,
				trace_flags: "01",
			});
		});
		log.info("outside");
		expect(lines[1]).not.toHaveProperty("trace_id");
	});

	it("has no trace fields outside a span", () => {
		expect(traceFields()).toEqual({});
	});

	describe("with telemetry on", () => {
		const exported = inMemoryLogs();
		afterAll(() => exported.stop());
		const ON = { OTEL_EXPORTER_OTLP_ENDPOINT: "http://collector:4318" };

		it("also ships each line over OTLP, tied to its trace", () => {
			const { lines, stream } = capture();
			const log = createLogger({ env: ON, stream });
			tracing.tracer.startActiveSpan("work", (span) => {
				log.error({ status: 500 }, "request failed");
				span.end();
				const [record] = exported.records();
				expect(lines).toHaveLength(1);
				expect(record.body).toBe("request failed");
				expect(record.severityText).toBe("ERROR");
				expect(record.attributes).toMatchObject({ status: 500 });
				expect(record.spanContext?.traceId).toBe(span.spanContext().traceId);
			});
		});

		it("keeps logs on stdout only with OTEL_LOGS_EXPORTER=none", () => {
			const before = exported.records().length;
			const { lines, stream } = capture();
			createLogger({ env: { ...ON, OTEL_LOGS_EXPORTER: "none" }, stream }).info(
				"local",
			);
			expect(lines).toHaveLength(1);
			expect(exported.records()).toHaveLength(before);
		});
	});
});
