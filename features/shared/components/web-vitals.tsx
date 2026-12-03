"use client";

import { useReportWebVitals } from "next/web-vitals";
import { routeTemplate } from "@/lib/web-vitals";

/** Sends each web vital to /api/vitals; renders nothing. */
export function WebVitals() {
	useReportWebVitals(({ name, value, rating }) => {
		const body = JSON.stringify({
			name,
			value,
			rating,
			route: routeTemplate(window.location.pathname),
		});
		const blob = new Blob([body], { type: "application/json" });
		if (!navigator.sendBeacon?.("/api/vitals", blob)) {
			void fetch("/api/vitals", {
				method: "POST",
				body,
				keepalive: true,
			}).catch(() => {});
		}
	});
	return null;
}
