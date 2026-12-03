import { errorReporter } from "@/lib/telemetry/client";

// Catch uncaught errors from the first moment (no-op unless reporting is on).
void errorReporter.start();
