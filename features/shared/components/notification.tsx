"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle, Info, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { get, patch } from "@/lib/api-client";
import { createHudsonSocket } from "@/lib/hudson-socket";
import { cn } from "@/lib/utils";

type NotificationItem = {
	id: string;
	title: string;
	description: string;
	type: "INFO" | "SUCCESS" | "ALERT";
	targetUrl: string | null;
	readAt: string | null;
	createdAt: string;
};

const icon = {
	INFO: <Info className="h-5 w-5 text-primary" />,
	SUCCESS: <CheckCircle className="h-5 w-5 text-success" />,
	ALERT: <TriangleAlert className="h-5 w-5 text-destructive" />,
};

/** Bell with live unread count; only rendered for signed-in users. */
export const Notification = () => {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const queryClient = useQueryClient();
	const list = useQuery({
		queryKey: ["notifications"],
		queryFn: () => get<NotificationItem[]>("/notification?limit=30"),
		refetchOnWindowFocus: true,
	});

	// Server pushes a ping whenever our notifications change.
	useEffect(() => {
		const socket = createHudsonSocket("notifications");
		socket.on("notification:changed", () => {
			void queryClient.invalidateQueries({ queryKey: ["notifications"] });
			void queryClient.invalidateQueries({ queryKey: ["me"] });
		});
		socket.connect();
		return () => {
			socket.removeAllListeners();
			socket.disconnect();
		};
	}, [queryClient]);

	const markRead = useMutation({
		mutationFn: (id: string) => patch(`/notification/${id}/read`, {}),
		onSettled: () =>
			queryClient.invalidateQueries({ queryKey: ["notifications"] }),
	});
	const markAll = useMutation({
		mutationFn: () => patch("/notification/read-all", {}),
		onSettled: () =>
			queryClient.invalidateQueries({ queryKey: ["notifications"] }),
	});

	const items = list.data ?? [];
	const unread = items.filter((item) => !item.readAt).length;

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger asChild>
				<Button
					variant="outline"
					size="icon"
					className="relative"
					aria-label={
						unread ? `Notifications (${unread} unread)` : "Notifications"
					}
				>
					<Bell className="h-5 w-5 text-primary" />
					{unread > 0 && (
						<span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-bold text-white">
							{unread > 9 ? "9+" : unread}
						</span>
					)}
				</Button>
			</SheetTrigger>

			<SheetContent className="flex w-full flex-col sm:max-w-md">
				<SheetHeader>
					<SheetTitle className="text-2xl text-primary">
						Notifications
					</SheetTitle>
					<SheetDescription>Race invites, badges and results.</SheetDescription>
				</SheetHeader>

				<div className="mt-4 flex-1 space-y-2 overflow-y-auto">
					{list.isLoading && (
						<p className="text-center text-sm text-muted-foreground">
							Loading...
						</p>
					)}
					{list.error && (
						<p className="text-center text-sm text-destructive">
							Couldn&apos;t load notifications.
						</p>
					)}
					{!list.isLoading && items.length === 0 && (
						<p className="text-center text-sm text-muted-foreground">
							You&apos;re all caught up.
						</p>
					)}
					{items.map((item) => (
						<button
							type="button"
							key={item.id}
							onClick={() => {
								if (!item.readAt) markRead.mutate(item.id);
								setOpen(false);
								if (item.targetUrl) router.push(item.targetUrl);
							}}
							className={cn(
								"flex w-full items-start gap-3 rounded-lg p-3 text-left transition hover:bg-muted",
								!item.readAt && "bg-muted/60",
							)}
						>
							{icon[item.type]}
							<span className="flex-1">
								<span className="block font-semibold">{item.title}</span>
								<span className="block text-sm text-muted-foreground">
									{item.description}
								</span>
								<span className="block text-xs text-muted-foreground">
									{new Date(item.createdAt).toLocaleString()}
								</span>
							</span>
							{!item.readAt && (
								<span className="mt-1 h-2 w-2 rounded-full bg-primary">
									<span className="sr-only">unread</span>
								</span>
							)}
						</button>
					))}
				</div>

				<div className="flex justify-end border-t border-border pt-4">
					<Button
						variant="secondary"
						disabled={unread === 0 || markAll.isPending}
						onClick={() => markAll.mutate()}
					>
						Mark all as read
					</Button>
				</div>
			</SheetContent>
		</Sheet>
	);
};
