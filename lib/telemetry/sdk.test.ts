import { ROOT_CONTEXT, SpanKind, trace } from "@opentelemetry/api";
import { SamplingDecision } from "@opentelemetry/sdk-trace";
import { describe, expect, it } from "vitest";
import pkg from "@/package.json";
import { release } from "./release";
import {
	isUntraced,
	logExportEnabled,
	sampler,
	serviceAttributes,
	telemetryEnabled,
} from "./sdk";

describe("telemetryEnabled", () => {
	it("is off with nothing configured (dev, tests, CI)", () => {
		expect(telemetryEnabled({})).toBe(false);
	});

	it.each([
		"OTEL_EXPORTER_OTLP_ENDPOINT",
		"OTEL_EXPORTER_OTLP_TRACES_ENDPOINT",
		"OTEL_TRACES_EXPORTER",
		"OTEL_METRICS_EXPORTER",
		"OTEL_LOGS_EXPORTER",
	])("is on when %s is set", (name) => {
		expect(telemetryEnabled({ [name]: "x" })).toBe(true);
	});

	it("is off with OTEL_SDK_DISABLED, whatever else is set", () => {
		expect(
			telemetryEnabled({
				OTEL_EXPORTER_OTLP_ENDPOINT: "http://c:4318",
				OTEL_SDK_DISABLED: "true",
			}),
		).toBe(false);
	});
});

describe("logExportEnabled", () => {
	const on = { OTEL_EXPORTER_OTLP_ENDPOINT: "http://c:4318" };
	it("ships logs whenever telemetry is on", () => {
		expect(logExportEnabled(on)).toBe(true);
		expect(logExportEnabled({})).toBe(false);
	});
	it("keeps them on stdout with OTEL_LOGS_EXPORTER=none", () => {
		expect(logExportEnabled({ ...on, OTEL_LOGS_EXPORTER: "none" })).toBe(false);
	});
});

describe("isUntraced", () => {
	it.each([
		"/api/health",
		"/api/health?ready=1",
		"/api/vitals",
		"/monitoring",
		"/_next/static/chunks/app.js",
		"/_next/image?url=x",
		"/favicon.ico",
	])("skips %s", (url) => {
		expect(isUntraced(url)).toBe(true);
	});

	it.each([
		"/",
		"/result/abc",
		"/api/auth/get-session",
		"/api/card/result/1",
	])("traces %s", (url) => {
		expect(isUntraced(url)).toBe(false);
	});
});

describe("serviceAttributes", () => {
	it("names the build and the environment", () => {
		expect(
			serviceAttributes({
				GIT_SHA: "abc123",
				DEPLOYMENT_ENVIRONMENT: "staging",
			}),
		).toEqual({
			"service.version": "abc123",
			"deployment.environment.name": "staging",
		});
	});

	it("falls back to the package version and NODE_ENV", () => {
		expect(serviceAttributes({ NODE_ENV: "production" })).toEqual({
			"service.version": `tmcqueen@${pkg.version}`,
			"deployment.environment.name": "production",
		});
		expect(release({})).toBe(`tmcqueen@${pkg.version}`);
	});
});

describe("sampler", () => {
	const TRACE = "0af7651916cd43dd8448eb211c80319c";
	const decide = (
		name: string,
		attributes: Record<string, string> = {},
		env: Record<string, string> = {},
		context = ROOT_CONTEXT,
	) =>
		sampler(env).shouldSample(
			context,
			TRACE,
			name,
			SpanKind.SERVER,
			attributes,
			[],
		).decision;

	it("keeps real requests", () => {
		expect(decide("GET", { "http.target": "/result/abc" })).toBe(
			SamplingDecision.RECORD_AND_SAMPLED,
		);
		expect(decide("GET")).toBe(SamplingDecision.RECORD_AND_SAMPLED);
	});

	it.each([
		"/api/health",
		"/api/health?ready=1",
		"/api/vitals",
		"/monitoring",
	])("drops a trace starting at %s", (target) => {
		expect(decide("GET", { "http.target": target })).toBe(
			SamplingDecision.NOT_RECORD,
		);
	});

	it.each([
		"load route module",
		"load instrumentation module",
		"register instrumentation",
	])("drops start-up's %s", (name) => {
		expect(decide(name)).toBe(SamplingDecision.NOT_RECORD);
	});

	it("keeps only OTEL_TRACES_SAMPLER_ARG's share", () => {
		expect(decide("GET", {}, { OTEL_TRACES_SAMPLER_ARG: "0" })).toBe(
			SamplingDecision.NOT_RECORD,
		);
		expect(decide("GET", {}, { OTEL_TRACES_SAMPLER_ARG: "nonsense" })).toBe(
			SamplingDecision.RECORD_AND_SAMPLED,
		);
	});

	it("follows the caller's decision for a continued trace", () => {
		const sampled = trace.setSpanContext(ROOT_CONTEXT, {
			traceId: TRACE,
			spanId: "b7ad6b7169203331",
			traceFlags: 1,
			isRemote: true,
		});
		expect(
			decide(
				"load route module",
				{},
				{ OTEL_TRACES_SAMPLER_ARG: "0" },
				sampled,
			),
		).toBe(SamplingDecision.RECORD_AND_SAMPLED);
	});
});
