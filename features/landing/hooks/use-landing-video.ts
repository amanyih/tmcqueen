"use client";

import { useCallback, useEffect, useState } from "react";

const KEY = "keys-landing-video";

/** Whether the landing video plays. Off by default for reduced motion. */
export function useLandingVideo() {
	const [on, setOn] = useState(true);
	useEffect(() => {
		try {
			const saved = localStorage.getItem(KEY);
			if (saved) setOn(saved === "on");
			else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
				setOn(false);
		} catch {
			// storage unavailable
		}
	}, []);
	const toggle = useCallback(() => {
		setOn((current) => {
			try {
				localStorage.setItem(KEY, current ? "off" : "on");
			} catch {
				// storage unavailable
			}
			return !current;
		});
	}, []);
	return { on, toggle };
}
