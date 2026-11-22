export function formatDuration(ms: number) {
	const minutes = Math.round(ms / 60_000);
	if (minutes < 60) return `${minutes}m`;
	return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export const testLabel = (mode: "TIME" | "WORDS", submode: number) =>
	mode === "TIME" ? `${submode}s` : `${submode} words`;
