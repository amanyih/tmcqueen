"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { FeedbackDialog } from "@/features/feedback/feedback-dialog";

export const AlertProvider = ({ children }: { children: React.ReactNode }) => {
	const [_isOnline, setIsOnline] = useState(true);

	useEffect(() => {
		// Initial check
		if (typeof window !== "undefined") {
			setIsOnline(navigator.onLine);
		}

		const handleOnline = () => {
			setIsOnline(true);
			toast.success("Back online", {
				description: "You are connected to the internet.",
			});
		};

		const handleOffline = () => {
			setIsOnline(false);
			toast.error("No internet connection", {
				description: "Please check your network settings.",
			});
		};

		window.addEventListener("online", handleOnline);
		window.addEventListener("offline", handleOffline);

		return () => {
			window.removeEventListener("online", handleOnline);
			window.removeEventListener("offline", handleOffline);
		};
	}, []);

	return (
		<>
			{children}
			<Toaster />
			<FeedbackDialog />
		</>
	);
};
