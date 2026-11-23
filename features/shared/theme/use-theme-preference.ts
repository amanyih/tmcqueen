"use client";

import { useTheme } from "next-themes";
import { useCallback } from "react";
import { patch } from "@/lib/api-client";
import { useAuthStore } from "@/store";

export type ThemeMode = "light" | "dark" | "system";

/** Light/dark/system: applied locally and saved to the account if signed in. */
export function useThemePreference() {
	const { theme, setTheme } = useTheme();
	const signedIn = useAuthStore((s) => s.isAuthenticated);

	const set = useCallback(
		(mode: ThemeMode) => {
			setTheme(mode);
			if (signedIn) {
				void patch("/configuration/me", { theme: mode.toUpperCase() }).catch(
					() => undefined,
				);
			}
		},
		[setTheme, signedIn],
	);

	return { theme: (theme ?? "system") as ThemeMode, setTheme: set };
}
