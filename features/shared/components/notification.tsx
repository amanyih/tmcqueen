"use client";

import { Bell, CheckCircle, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { get, patch } from "@/lib/api-client";

type NotificationItem = {
	id: string;
	title: string;
	description: string;
	type: "INFO" | "SUCCESS" | "ALERT";
	readAt: string | null;
};

const Notification = () => {
	const [notifications, setNotifications] = useState<NotificationItem[]>([]);
	const [loading, setLoading] = useState(false);

	const loadNotifications = useCallback(async () => {
		setLoading(true);
		try {
			const items = await get<NotificationItem[]>("/notification");
			setNotifications(items);
		} catch (_error) {
			setNotifications([]);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void loadNotifications();
	}, [loadNotifications]);

	const unreadCount = notifications.filter((item) => !item.readAt).length;

	return (
		<Sheet>
			<SheetTrigger asChild>
				<Button variant="outline" size="icon" className="relative">
					<Bell
						className="cursor-pointer text-primary hover:text-primary/80 transition duration-200 ease-in-out"
						size={24}
					/>

					{unreadCount > 0 && (
						<span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-xs font-bold text-white">
							{unreadCount}
						</span>
					)}
				</Button>
			</SheetTrigger>

			<SheetContent className="w-[400px] sm:w-[450px]">
				<SheetHeader>
					<SheetTitle className="text-2xl font-bold text-primary">
						Notifications
					</SheetTitle>
					<SheetDescription className="text-muted-foreground">
						Stay updated with your latest race activities and stats.
					</SheetDescription>
				</SheetHeader>

				<div className="mt-4 space-y-4">
					{loading && (
						<p className="text-muted-foreground text-center text-sm">
							Loading notifications...
						</p>
					)}
					{notifications.map((notification) => (
						<div
							key={notification.id}
							className="flex items-start justify-between p-3 rounded-lg bg-muted hover:bg-muted/80 transition-all duration-200"
						>
							<div className="flex items-start gap-3">
								{notification.type === "INFO" && (
									<Bell className="text-blue-500 h-6 w-6" />
								)}
								{notification.type === "SUCCESS" && (
									<CheckCircle className="text-green-500 h-6 w-6" />
								)}
								{notification.type === "ALERT" && (
									<XCircle className="text-red-500 h-6 w-6" />
								)}

								<div>
									<p className="font-semibold text-foreground">
										{notification.title}
									</p>
									<p className="text-sm text-muted-foreground">
										{notification.description}
									</p>
								</div>
							</div>
						</div>
					))}

					{!loading && notifications.length === 0 && (
						<p className="text-muted-foreground text-center text-sm">
							No new notifications
						</p>
					)}
				</div>

				<Separator className="my-4" />

				<div className="flex justify-end">
					<Button
						variant="secondary"
						className="hover:bg-primary hover:text-white transition"
						onClick={async () => {
							await patch("/notification/read-all", {});
							await loadNotifications();
						}}
					>
						Mark all as read
					</Button>
				</div>
			</SheetContent>
		</Sheet>
	);
};

export { Notification };
