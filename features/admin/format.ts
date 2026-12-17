/** Shown for a group too small to report (fewer than five people). */
export const SMALL = "<5";

/** A share 0–1 as a percentage; null means "too few to say". */
export function pct(share: number | null | undefined, digits = 0) {
	if (share === null || share === undefined) return SMALL;
	return `${(share * 100).toFixed(digits)}%`;
}

/** A count of people; null means fewer than five. */
export function people(n: number | null | undefined) {
	if (n === null || n === undefined) return SMALL;
	return n.toLocaleString("en-US");
}

export const count = (n: number) => n.toLocaleString("en-US");

export function bytes(n: number) {
	const units = ["B", "KB", "MB", "GB", "TB"];
	let v = n;
	let i = 0;
	while (v >= 1024 && i < units.length - 1) {
		v /= 1024;
		i++;
	}
	return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

/** "+12%" / "−8%" / "new" / "—" against the period before. */
export function change(now: number, before: number) {
	if (before === 0) return now === 0 ? "—" : "new";
	const p = Math.round(((now - before) / before) * 100);
	if (p === 0) return "±0%";
	return p > 0 ? `+${p}%` : `−${Math.abs(p)}%`;
}

export function duration(seconds: number) {
	const d = Math.floor(seconds / 86_400);
	const h = Math.floor((seconds % 86_400) / 3600);
	const m = Math.floor((seconds % 3600) / 60);
	return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export const shortDay = (iso: string) =>
	new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		timeZone: "UTC",
	});
