"use client";

import { useCallback, useEffect, useState } from "react";

const KEY = "tmq-race-sound";
let context: AudioContext | null = null;

/** A short sine blip; quiet and dependency-free. */
function blip(frequency: number, ms: number) {
	try {
		context ??= new AudioContext();
		const osc = context.createOscillator();
		const gain = context.createGain();
		osc.frequency.value = frequency;
		gain.gain.setValueAtTime(0.0001, context.currentTime);
		gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.01);
		gain.gain.exponentialRampToValueAtTime(
			0.0001,
			context.currentTime + ms / 1000,
		);
		osc.connect(gain).connect(context.destination);
		osc.start();
		osc.stop(context.currentTime + ms / 1000);
	} catch {
		// Audio unavailable; stay silent.
	}
}

/** Countdown sounds, off by default and remembered per browser. */
export function useRaceSound() {
	const [enabled, setEnabled] = useState(false);
	useEffect(() => {
		try {
			setEnabled(localStorage.getItem(KEY) === "on");
		} catch {
			// storage unavailable
		}
	}, []);
	const toggle = useCallback(() => {
		setEnabled((on) => {
			try {
				localStorage.setItem(KEY, on ? "off" : "on");
			} catch {
				// storage unavailable
			}
			return !on;
		});
	}, []);
	const tick = useCallback(() => enabled && blip(660, 120), [enabled]);
	const go = useCallback(() => enabled && blip(990, 260), [enabled]);
	return { enabled, toggle, tick, go };
}
