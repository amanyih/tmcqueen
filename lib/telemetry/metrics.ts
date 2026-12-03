/**
 * The site's own metrics, next to the HTTP and runtime metrics the
 * instrumentation records. No-ops unless telemetry is on. Attribute values
 * come from small fixed sets (route templates, ratings), never ids.
 */
import {
	type Attributes,
	type Meter,
	type MeterProvider,
	metrics,
} from "@opentelemetry/api";
import type { Vital } from "@/lib/web-vitals";

const MS = [
	50, 100, 200, 300, 500, 800, 1000, 1800, 2500, 3000, 4000, 6000, 10000,
];
const SHIFT = [0.01, 0.05, 0.1, 0.15, 0.25, 0.5, 1];

function create(meter: Meter) {
	const ms = (name: string, description: string) =>
		meter.createHistogram(`tmcqueen.webvital.${name}`, {
			description,
			unit: "ms",
			advice: { explicitBucketBoundaries: MS },
		});
	return {
		LCP: ms("lcp", "Largest contentful paint"),
		INP: ms("inp", "Interaction to next paint"),
		FCP: ms("fcp", "First contentful paint"),
		TTFB: ms("ttfb", "Time to first byte"),
		CLS: meter.createHistogram("tmcqueen.webvital.cls", {
			description: "Cumulative layout shift",
			unit: "1",
			advice: { explicitBucketBoundaries: SHIFT },
		}),
	};
}

type Instruments = ReturnType<typeof create>;
let current: { provider: MeterProvider; instruments: Instruments } | undefined;

/** Instruments from the provider registered now (rebound if it changed). */
function instruments() {
	const provider = metrics.getMeterProvider();
	if (current?.provider !== provider) {
		current = {
			provider,
			instruments: create(provider.getMeter("tmcqueen")),
		};
	}
	return current.instruments;
}

export const telemetry = {
	/** One web vital from a visitor's browser. */
	webVital({ name, value, rating, route }: Vital) {
		const attributes: Attributes = { route, rating };
		instruments()[name].record(value, attributes);
	},
};
