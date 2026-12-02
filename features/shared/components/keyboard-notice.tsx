"use client";

import { Keyboard } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const DISMISSED = "keys:keyboard-notice-dismissed";

/** Touch-only device (phone, tablet without a trackpad or mouse). */
function touchOnly() {
	return (
		window.matchMedia("(pointer: coarse)").matches &&
		!window.matchMedia("(any-pointer: fine)").matches
	);
}

/**
 * On touch-only devices, says up front that tests are made for a physical
 * keyboard. Goes away for good with "Continue anyway", and by itself as soon
 * as a hardware key is pressed (a tablet with a keyboard attached).
 */
export function KeyboardNotice() {
	const [show, setShow] = useState(false);

	useEffect(() => {
		if (localStorage.getItem(DISMISSED) || !touchOnly()) return;
		setShow(true);
		// On-screen keyboards report "Unidentified" (keyCode 229) keys.
		const onKey = (event: KeyboardEvent) => {
			if (event.key && event.key !== "Unidentified" && event.keyCode !== 229)
				setShow(false);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	if (!show) return null;
	const dismiss = () => {
		localStorage.setItem(DISMISSED, "1");
		setShow(false);
	};

	return (
		<div
			role="dialog"
			aria-labelledby="keyboard-notice-title"
			className="fixed inset-x-3 bottom-3 z-50 rounded-2xl border bg-card p-4 shadow-lg sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-sm"
		>
			<p
				id="keyboard-notice-title"
				className="flex items-center gap-2 text-sm font-medium"
			>
				<Keyboard className="h-4 w-4 text-primary" />
				Made for a physical keyboard
			</p>
			<p className="mt-1.5 text-sm text-muted-foreground">
				Tests and races measure real key presses, so on-screen keyboards give
				odd results. Use a computer, or connect a keyboard to this device.
			</p>
			<div className="mt-3 flex justify-end">
				<Button size="sm" variant="outline" onClick={dismiss}>
					Continue anyway
				</Button>
			</div>
		</div>
	);
}
