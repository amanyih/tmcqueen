"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { get } from "@/lib/api-client";
import { createHudsonSocket } from "@/lib/hudson-socket";
import type { Ack, RaceMessage, RaceProgressEvent, RaceState } from "../types";

export type ConnectionStatus =
	| "connecting"
	| "connected"
	| "reconnecting"
	| "error";

const PROGRESS_INTERVAL_MS = 150;

/**
 * Connects to a race room and keeps the server's race state, live progress
 * and chat in sync. All race actions go through the socket and resolve with
 * the server's acknowledgement.
 */
export function useRace(raceId: string) {
	const [race, setRace] = useState<RaceState | null>(null);
	const [progress, setProgress] = useState<Record<string, RaceProgressEvent>>(
		{},
	);
	const [messages, setMessages] = useState<RaceMessage[]>([]);
	const [connection, setConnection] = useState<ConnectionStatus>("connecting");
	const [error, setError] = useState<string | null>(null);
	/** serverTime − clientTime, so countdowns agree across machines. */
	const [clockOffset, setClockOffset] = useState(0);
	const socketRef = useRef<Socket | null>(null);

	const applyState = useCallback(
		(state: RaceState) => {
			if (state.id !== raceId) return;
			setClockOffset(new Date(state.serverTime).getTime() - Date.now());
			setRace(state);
			// Snapshots carry authoritative positions; drop stale live updates.
			setProgress({});
		},
		[raceId],
	);

	useEffect(() => {
		let active = true;
		const socket = createHudsonSocket("race");
		socketRef.current = socket;

		get<RaceState>(`/race/${raceId}`)
			.then((state) => active && applyState(state))
			.catch((err) => {
				if (active) {
					setError(err instanceof Error ? err.message : "Could not load race.");
				}
			});
		get<RaceMessage[]>(`/race/${raceId}/messages`)
			.then((history) => active && setMessages(history))
			.catch(() => undefined);

		socket.on("connect", async () => {
			setConnection("connected");
			// Watch only: opening a race (e.g. from an invite) never joins it.
			const ack: Ack<RaceState> = await socket
				.timeout(5000)
				.emitWithAck("race:watch", { raceId })
				.catch(() => ({ ok: false, error: "Could not load the race." }));
			if (!active) return;
			if (ack.ok) {
				setError(null);
				applyState(ack.data);
			} else {
				setError(ack.error);
			}
		});
		socket.on("disconnect", () => active && setConnection("reconnecting"));
		socket.on("connect_error", () => active && setConnection("error"));
		socket.on("race:state", applyState);
		// Everyone's progress arrives in one batch (at most every 150 ms).
		socket.on(
			"race:progress-batch",
			(batch: {
				raceId: string;
				updates: Omit<RaceProgressEvent, "raceId">[];
			}) => {
				if (batch.raceId !== raceId) return;
				setProgress((current) => {
					const next = { ...current };
					for (const u of batch.updates) next[u.userId] = { raceId, ...u };
					return next;
				});
			},
		);
		socket.on("race:message", (message: RaceMessage) => {
			setMessages((current) =>
				current.some((m) => m.id === message.id)
					? current
					: [...current, message],
			);
		});
		socket.connect();

		return () => {
			active = false;
			socket.emit("race:leave", { raceId });
			socket.removeAllListeners();
			socket.disconnect();
			socketRef.current = null;
		};
	}, [raceId, applyState]);

	const emit = useCallback(
		async <T>(event: string, payload: object): Promise<Ack<T>> => {
			const socket = socketRef.current;
			if (!socket?.connected) {
				return { ok: false, error: "Not connected to the race server." };
			}
			try {
				return await socket
					.timeout(8000)
					.emitWithAck(event, { raceId, ...payload });
			} catch {
				return { ok: false, error: "The race server did not respond." };
			}
		},
		[raceId],
	);

	// Progress is sent at most every PROGRESS_INTERVAL_MS (latest value wins).
	const pendingPosition = useRef<number | null>(null);
	const progressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const sendProgress = useCallback(
		(position: number) => {
			pendingPosition.current = position;
			if (progressTimer.current) return;
			progressTimer.current = setTimeout(() => {
				progressTimer.current = null;
				if (pendingPosition.current !== null) {
					socketRef.current?.emit("race:progress", {
						raceId,
						position: pendingPosition.current,
					});
					pendingPosition.current = null;
				}
			}, PROGRESS_INTERVAL_MS);
		},
		[raceId],
	);
	useEffect(
		() => () => {
			if (progressTimer.current) clearTimeout(progressTimer.current);
		},
		[],
	);

	const join = useCallback(async () => {
		const ack = await emit<RaceState>("race:join", {});
		if (ack.ok) applyState(ack.data);
		return ack;
	}, [emit, applyState]);
	const start = useCallback(() => emit<RaceState>("race:start", {}), [emit]);
	const leave = useCallback(() => emit<boolean>("race:leave", {}), [emit]);
	const finish = useCallback(
		(typedText: string, mistakes: number, elapsedMs?: number) =>
			emit<RaceState>("race:finish", { typedText, mistakes, elapsedMs }),
		[emit],
	);
	const sendMessage = useCallback(
		(content: string) => emit<RaceMessage>("race:message", { content }),
		[emit],
	);

	return {
		race,
		progress,
		messages,
		connection,
		error,
		clockOffset,
		join,
		start,
		leave,
		finish,
		sendProgress,
		sendMessage,
	};
}

/** Milliseconds until `iso` on the server's clock, ticking. */
export function useServerCountdown(iso: string | null, clockOffset: number) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		if (!iso) return;
		const id = setInterval(() => setNow(Date.now()), 100);
		return () => clearInterval(id);
	}, [iso]);
	if (!iso) return null;
	return Math.max(0, new Date(iso).getTime() - (now + clockOffset));
}
