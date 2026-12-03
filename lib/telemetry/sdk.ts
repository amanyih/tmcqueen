/**
 * OpenTelemetry for the site's server: traces (Next.js's own spans, calls
 * to hudson with W3C traceparent, Better Auth's Postgres queries), metrics
 * (HTTP, runtime, web vitals) and logs, exported over OTLP. Configured with
 * the standard OTEL_* variables; off unless an exporter is configured.
 */
import type { IncomingMessage } from "node:http";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { RuntimeNodeInstrumentation } from "@opentelemetry/instrumentation-runtime-node";
import { UndiciInstrumentation } from "@opentelemetry/instrumentation-undici";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { NodeSDK } from "@opentelemetry/sdk-node";
import {
	ParentBasedSampler,
	type Sampler,
	SamplingDecision,
	TraceIdRatioBasedSampler,
} from "@opentelemetry/sdk-trace";
import { release } from "./release";
import { telemetryEnabled } from "./settings";

export { logExportEnabled, telemetryEnabled } from "./settings";

type Env = Record<string, string | undefined>;

/**
 * Requests that say nothing about real traffic: probes, build assets, and
 * the telemetry endpoints themselves.
 */
export function isUntraced(url = "") {
	return /^\/(api\/health|api\/vitals|monitoring|_next\/(static|image|webpack-hmr)|favicon)/.test(
		url,
	);
}

/** Spans Next.js makes while starting up, each as a trace of its own. */
const STARTUP_SPANS = new Set([
	"load route module",
	"load instrumentation module",
	"register instrumentation",
]);

/**
 * Which traces to keep. A trace that starts at a probe, a beacon or start-up
 * is dropped (with everything under it); the rest follow
 * OTEL_TRACES_SAMPLER_ARG (the share to keep, default all). A trace
 * continued from a caller follows the caller's decision.
 */
export function sampler(env: Env = process.env): Sampler {
	const ratio = Number(env.OTEL_TRACES_SAMPLER_ARG ?? 1);
	const keep = new TraceIdRatioBasedSampler(
		Number.isFinite(ratio) && ratio >= 0 && ratio <= 1 ? ratio : 1,
	);
	const root: Sampler = {
		shouldSample(context, traceId, name, _kind, attributes) {
			const target = attributes["http.target"];
			if (
				STARTUP_SPANS.has(name) ||
				(typeof target === "string" && isUntraced(target))
			) {
				return { decision: SamplingDecision.NOT_RECORD };
			}
			return keep.shouldSample(context, traceId);
		},
		toString: () => `TmcqueenSampler{${keep}}`,
	};
	return new ParentBasedSampler({ root });
}

export function instrumentations() {
	return [
		// Request duration and status metrics; Next.js adds its own route spans.
		new HttpInstrumentation({
			ignoreIncomingRequestHook: (req: IncomingMessage) => isUntraced(req.url),
		}),
		// fetch() to hudson, carrying traceparent.
		new UndiciInstrumentation(),
		// Better Auth's queries. Only the statement shape, never its values.
		new PgInstrumentation({ enhancedDatabaseReporting: false }),
		new RuntimeNodeInstrumentation(),
	];
}

export function serviceAttributes(env: Env = process.env) {
	return {
		"service.version": release(env),
		"deployment.environment.name":
			env.DEPLOYMENT_ENVIRONMENT || env.NODE_ENV || "development",
	};
}

let sdk: NodeSDK | undefined;

export function startTelemetry(env: Env = process.env) {
	if (sdk || !telemetryEnabled(env)) return sdk;
	// Stable HTTP metric and attribute names (http.server.request.duration).
	env.OTEL_SEMCONV_STABILITY_OPT_IN ??= "http";
	sdk = new NodeSDK({
		serviceName: env.OTEL_SERVICE_NAME || "tmcqueen",
		resource: resourceFromAttributes(serviceAttributes(env)),
		instrumentations: instrumentations(),
		sampler: sampler(env),
	});
	sdk.start();
	return sdk;
}

export async function stopTelemetry() {
	await sdk?.shutdown();
	sdk = undefined;
}
