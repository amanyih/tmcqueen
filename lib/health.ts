/**
 * Live: the server answers. Ready: it can also reach its database (route
 * traffic on this). The checks never say more than ok or failing.
 */
export async function health(
	ready: boolean,
	pingDatabase: () => Promise<unknown>,
	timeoutMs = 2_000,
): Promise<{ status: number; body: Record<string, unknown> }> {
	if (!ready) return { status: 200, body: { status: "ok" } };
	let timer: ReturnType<typeof setTimeout> | undefined;
	const database = await Promise.race([
		pingDatabase().then(() => "ok" as const),
		new Promise<"failing">((resolve) => {
			timer = setTimeout(() => resolve("failing"), timeoutMs);
		}),
	])
		.catch(() => "failing" as const)
		.finally(() => clearTimeout(timer));
	const ok = database === "ok";
	return {
		status: ok ? 200 : 503,
		body: { status: ok ? "ok" : "failing", checks: { database } },
	};
}
