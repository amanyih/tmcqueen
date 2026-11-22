/**
 * A guest's last finished test, kept in localStorage so it can be saved once
 * they sign in (also across the OAuth round trip or a verification tab).
 * Only the most recent result is kept, and it expires after an hour.
 */
const KEY = "tmq-pending-result";
export const PENDING_RESULT_TTL_MS = 60 * 60 * 1000;

export type PendingResult = { attemptId: string } & Record<string, unknown>;

type Stored = { savedAt: number; payload: PendingResult };

function storage(): Storage | null {
	try {
		return typeof window === "undefined" ? null : window.localStorage;
	} catch {
		return null;
	}
}

export function stashPendingResult(payload: PendingResult, now = Date.now()) {
	try {
		storage()?.setItem(
			KEY,
			JSON.stringify({ savedAt: now, payload } satisfies Stored),
		);
	} catch {
		// Storage full or blocked: the result just won't be saved later.
	}
}

export function peekPendingResult(now = Date.now()): PendingResult | null {
	try {
		const raw = storage()?.getItem(KEY);
		if (!raw) return null;
		const stored = JSON.parse(raw) as Stored;
		if (
			typeof stored?.savedAt !== "number" ||
			typeof stored.payload?.attemptId !== "string" ||
			now - stored.savedAt > PENDING_RESULT_TTL_MS
		) {
			clearPendingResult();
			return null;
		}
		return stored.payload;
	} catch {
		clearPendingResult();
		return null;
	}
}

export function clearPendingResult() {
	try {
		storage()?.removeItem(KEY);
	} catch {
		// ignore
	}
}
