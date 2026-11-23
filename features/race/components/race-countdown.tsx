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
	// Five start lights come on one per second; all go green at GO.
	const lit = showGo ? 5 : Math.max(1, Math.min(5, 6 - (seconds ?? 5)));

	return (
		<div
			className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/85 backdrop-blur-[2px]"
			aria-live="assertive"
			data-testid="countdown"
		>
			<div className="flex flex-col items-center gap-5">
				<div className="flex gap-3" aria-hidden>
					{Array.from({ length: 5 }, (_, i) => (
						<span
							key={i}
							className={
								showGo
									? "h-7 w-7 rounded-full bg-success shadow-[0_0_24px_hsl(var(--success))]"
									: i < lit
										? "h-7 w-7 rounded-full bg-error shadow-[0_0_24px_hsl(var(--error))]"
										: "h-7 w-7 rounded-full border border-border bg-muted"
							}
						/>
					))}
				</div>
				<span
					key={label}
					className={
						showGo
							? "animate-countdown font-mono text-8xl font-semibold tracking-tight text-success"
							: "animate-countdown font-mono text-8xl font-semibold tracking-tight text-primary"
					}
				>
					{label}
				</span>
			</div>
		</div>
	);
}
