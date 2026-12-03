/**
 * In-memory OpenTelemetry for unit tests: what the site would export,
 * collected on demand.
 */
import { context, logs, metrics, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import {
	InMemoryLogRecordExporter,
	LoggerProvider,
	SimpleLogRecordProcessor,
} from "@opentelemetry/sdk-logs";
import {
	AggregationTemporality,
	DataPointType,
	MeterProvider,
	MetricReader,
} from "@opentelemetry/sdk-metrics";
import {
	InMemorySpanExporter,
	SimpleSpanProcessor,
	TracerProvider,
} from "@opentelemetry/sdk-trace";

class TestReader extends MetricReader {
	constructor() {
		super({
			aggregationTemporalitySelector: () => AggregationTemporality.CUMULATIVE,
		});
	}
	protected async onForceFlush() {}
	protected async onShutdown() {}
}

type Attrs = Record<string, unknown>;

const matches = (attributes: Attrs, wanted: Attrs) =>
	Object.entries(wanted).every(([k, v]) => attributes[k] === v);

/** A fresh in-memory meter provider, registered globally. */
export function inMemoryMetrics() {
	const reader = new TestReader();
	const provider = new MeterProvider({ readers: [reader] });
	metrics.disable();
	metrics.setGlobalMeterProvider(provider);

	async function points(name: string) {
		const { resourceMetrics } = await reader.collect();
		return resourceMetrics.scopeMetrics
			.flatMap((s) => s.metrics)
			.filter((m) => m.descriptor.name === name)
			.flatMap((m) =>
				m.dataPoints.map((p) => ({
					type: m.dataPointType,
					unit: m.descriptor.unit,
					...p,
				})),
			);
	}

	return {
		/** Histogram samples: count, sum and the unit. */
		async histogram(name: string, attributes: Attrs = {}) {
			const found = (await points(name)).filter(
				(p) =>
					p.type === DataPointType.HISTOGRAM &&
					matches(p.attributes, attributes),
			);
			return found.reduce(
				(acc, p) => {
					const v = p.value as { count: number; sum?: number };
					return {
						count: acc.count + v.count,
						sum: acc.sum + (v.sum ?? 0),
						unit: p.unit,
					};
				},
				{ count: 0, sum: 0, unit: undefined as string | undefined },
			);
		},
		async stop() {
			await provider.shutdown();
			metrics.disable();
		},
	};
}

let tracing:
	| { exporter: InMemorySpanExporter; provider: TracerProvider }
	| undefined;

/** In-memory tracing with async context, registered once per test file. */
export function inMemoryTracing() {
	if (!tracing) {
		const exporter = new InMemorySpanExporter();
		const provider = new TracerProvider({
			spanProcessors: [new SimpleSpanProcessor({ exporter })],
		});
		context.setGlobalContextManager(
			new AsyncLocalStorageContextManager().enable(),
		);
		trace.setGlobalTracerProvider(provider);
		tracing = { exporter, provider };
	}
	return {
		tracer: trace.getTracer("test"),
		async spans() {
			await tracing?.provider.forceFlush();
			return tracing?.exporter.getFinishedSpans() ?? [];
		},
	};
}

/** In-memory log records, registered globally. */
export function inMemoryLogs() {
	const exporter = new InMemoryLogRecordExporter();
	const provider = new LoggerProvider({
		processors: [new SimpleLogRecordProcessor({ exporter })],
	});
	logs.disable();
	logs.setGlobalLoggerProvider(provider);
	return {
		records: () => exporter.getFinishedLogRecords(),
		async stop() {
			await provider.shutdown();
			logs.disable();
		},
	};
}
