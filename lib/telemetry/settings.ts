/** Whether telemetry is on: some exporter is configured (OTEL_* settings). */
type Env = Record<string, string | undefined>;

const EXPORTER_SETTINGS = [
	"OTEL_EXPORTER_OTLP_ENDPOINT",
	"OTEL_EXPORTER_OTLP_TRACES_ENDPOINT",
	"OTEL_TRACES_EXPORTER",
	"OTEL_METRICS_EXPORTER",
	"OTEL_LOGS_EXPORTER",
];

export function telemetryEnabled(env: Env = process.env) {
	if (env.OTEL_SDK_DISABLED === "true") return false;
	return EXPORTER_SETTINGS.some((name) => Boolean(env[name]));
}

/** Log lines go out over OTLP too, unless OTEL_LOGS_EXPORTER=none. */
export function logExportEnabled(env: Env = process.env) {
	return telemetryEnabled(env) && env.OTEL_LOGS_EXPORTER !== "none";
}
