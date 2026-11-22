"use client";

import { useEffect } from "react";
import { usePreferences } from "@/features/shared/store/preferences";

/** Applies app-wide preferences to <html>. */
export function PreferencesEffects() {
	const reduceMotion = usePreferences((s) => s.reduceMotion);
	useEffect(() => {
		void usePreferences.persist.rehydrate();
	}, []);
	useEffect(() => {
		document.documentElement.classList.toggle("reduce-motion", reduceMotion);
	}, [reduceMotion]);
	return null;
}
