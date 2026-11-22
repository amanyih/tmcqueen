"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 3 · 2 · 1 · GO over the text. Each number pops in; "GO" lingers briefly
 * after the race starts.
 */
export function RaceCountdown({
	msToStart,
	running,
	onTick,
	onGo,
}: {
	msToStart: number | null;
	running: boolean;
	onTick?: () => void;
	onGo?: () => void;
}) {
	const seconds =
		msToStart === null ? null : Math.max(1, Math.ceil(msToStart / 1000));
	const [showGo, setShowGo] = useState(false);
	const lastTick = useRef<number | null>(null);

	useEffect(() => {
		if (seconds !== null && seconds <= 3 && lastTick.current !== seconds) {
			lastTick.current = seconds;
			onTick?.();
		}
	}, [seconds, onTick]);

	useEffect(() => {
		if (!running || lastTick.current === null) return;
		lastTick.current = null;
		onGo?.();
		setShowGo(true);
		const id = setTimeout(() => setShowGo(false), 700);
		return () => clearTimeout(id);
	}, [running, onGo]);

	if (!showGo && (seconds === null || running)) return null;
	const label = showGo ? "GO" : String(seconds);

	return (
		<div
			className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/85 backdrop-blur-[2px]"
			aria-live="assertive"
			data-testid="countdown"
		>
			<span
				key={label}
				className="animate-countdown font-mono text-8xl font-semibold tracking-tight text-primary"
			>
				{label}
			</span>
		</div>
	);
}
