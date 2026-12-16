import { browser } from "wxt/browser";
import { getResults, type PageResult, RESULTS } from "./store";

/** The Keys site and API (set at build time for tests). */
export const SITE = (
	import.meta.env.WXT_KEYS_SITE || "https://keys.amanuelh.com"
).replace(/\/$/, "");
export const API = (
	import.meta.env.WXT_KEYS_API || "https://api-keys.amanuelh.com/api"
).replace(/\/$/, "");
export const LINK_PAGE = `${SITE}/extension/link`;

export type Account = {
	token: string;
	username: string;
	displayName: string;
	avatar: string;
};

const ACCOUNT = "account";
const BATCH = 50;

export async function getAccount(): Promise<Account | null> {
	const got = await browser.storage.local.get(ACCOUNT);
	const a = got[ACCOUNT] as Account | undefined;
	return a && typeof a.token === "string" ? a : null;
}

class Unlinked extends Error {}

async function call<T>(token: string, path: string, init: RequestInit = {}) {
	const res = await fetch(`${API}${path}`, {
		...init,
		headers: {
			Authorization: `Bearer ${token}`,
			"Content-Type": "application/json",
			...(init.headers ?? {}),
		},
	});
	if (res.status === 401) throw new Unlinked();
	if (!res.ok) throw new Error(`Keys answered ${res.status}`);
	const body = (await res.json()) as { data?: T } | T;
	return (
		body && typeof body === "object" && "data" in body ? body.data : body
	) as T;
}

/** Checks a token with Keys and keeps it; then sends waiting results. */
export async function link(token: string): Promise<Account> {
	const clean = token.trim();
	if (!/^kx_[\w-]{20,}$/.test(clean)) {
		throw new Error("That isn't a Keys link code.");
	}
	let me: Omit<Account, "token">;
	try {
		me = await call(clean, "/extension/me");
	} catch (error) {
		throw error instanceof Unlinked
			? new Error("That code has expired. Get a new one on Keys.")
			: new Error("Couldn't reach Keys. Check your connection.");
	}
	const account = { token: clean, ...me };
	await browser.storage.local.set({ [ACCOUNT]: account });
	void sync().catch(() => {});
	return account;
}

/** Forgets the account here (and tells Keys, if it can). */
export async function unlink() {
	const account = await getAccount();
	await browser.storage.local.remove(ACCOUNT);
	if (account) {
		await call(account.token, "/extension/session", {
			method: "DELETE",
		}).catch(() => {});
	}
}

type Sent = { saved: number; ids: string[] };

const payload = (r: PageResult) => ({
	id: r.id,
	at: new Date(r.at).toISOString(),
	source: r.source,
	label: r.label,
	language: r.language ?? "english",
	wpm: Math.min(400, Math.max(0, r.wpm)),
	rawWpm: Math.min(500, Math.max(0, r.rawWpm)),
	accuracy: Math.min(100, Math.max(0, r.accuracy)),
	durationMs: Math.max(1, Math.round(r.durationMs)),
	chars: Math.max(1, r.chars),
	mistakes: Math.max(0, r.mistakes),
	keyStats: r.keyStats,
	bigramStats: r.bigramStats,
});

let running: Promise<number> | null = null;

/**
 * Sends every result the account doesn't have yet (including ones typed
 * before linking) and marks them synced. Returns how many were sent. A
 * revoked link is forgotten.
 */
export function sync(): Promise<number> {
	running ??= (async () => {
		try {
			const account = await getAccount();
			if (!account) return 0;
			let sent = 0;
			for (;;) {
				const waiting = (await getResults()).filter((r) => !r.synced);
				if (!waiting.length) return sent;
				const batch = waiting.slice(0, BATCH);
				let done: Sent;
				try {
					done = await call<Sent>(account.token, "/extension/results", {
						method: "POST",
						body: JSON.stringify({ results: batch.map(payload) }),
					});
				} catch (error) {
					if (error instanceof Unlinked) {
						await browser.storage.local.remove(ACCOUNT);
					}
					throw error;
				}
				const ids = new Set(done.ids);
				if (!ids.size) return sent;
				// Re-read: a result may have been added meanwhile.
				const latest = await getResults();
				await browser.storage.local.set({
					[RESULTS]: latest.map((r) =>
						ids.has(r.id) ? { ...r, synced: true } : r,
					),
				});
				sent += ids.size;
			}
		} finally {
			running = null;
		}
	})();
	return running;
}

/** How many results are still only in this browser. */
export async function waiting() {
	return (await getResults()).filter((r) => !r.synced).length;
}
