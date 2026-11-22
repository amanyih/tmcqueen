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
	INFO: <Info className="h-4 w-4" />,
	SUCCESS: <CheckCircle className="h-4 w-4" />,
	ALERT: <TriangleAlert className="h-4 w-4" />,
};

const iconTone = {
	INFO: "bg-primary/10 text-primary",
	SUCCESS: "bg-success/10 text-success",
	ALERT: "bg-destructive/10 text-destructive",
};

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

/** "just now", "5 min ago", "yesterday", or a date for older items. */
export function timeAgo(iso: string, now = Date.now()) {
	const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
	const abs = Math.abs(seconds);
	if (abs < 45) return "just now";
	if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
	if (abs < 86_400) return relative.format(Math.round(seconds / 3600), "hour");
	if (abs < 7 * 86_400)
		return relative.format(Math.round(seconds / 86_400), "day");
	return new Date(iso).toLocaleDateString();
}

function isToday(iso: string) {
	return new Date(iso).toDateString() === new Date().toDateString();
}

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

	const groups = [
		{ label: "Today", items: items.filter((i) => isToday(i.createdAt)) },
		{ label: "Earlier", items: items.filter((i) => !isToday(i.createdAt)) },
	].filter((g) => g.items.length);

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					className="relative"
					aria-label={
						unread ? `Notifications (${unread} unread)` : "Notifications"
					}
				>
					<Bell className="h-[1.05rem] w-[1.05rem]" />
					{unread > 0 && (
						<span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground ring-2 ring-background">
							{unread > 9 ? "9+" : unread}
						</span>
					)}
				</Button>
			</SheetTrigger>

			<SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-sm">
				<SheetHeader className="flex-row items-center justify-between space-y-0 border-b px-5 py-4 text-left">
					<div>
						<SheetTitle className="text-base">Notifications</SheetTitle>
						<SheetDescription className="text-xs">
							{unread ? `${unread} unread` : "You're all caught up"}
						</SheetDescription>
					</div>
					<Button
						variant="ghost"
						size="sm"
						className="mr-6"
						disabled={unread === 0 || markAll.isPending}
						onClick={() => markAll.mutate()}
					>
						Mark all as read
					</Button>
				</SheetHeader>

				<div className="flex-1 overflow-y-auto px-2 py-2">
					{list.isLoading && (
						<div className="space-y-2 p-3">
							{[0, 1, 2].map((i) => (
								<div
									key={i}
									className="h-14 animate-pulse rounded-lg bg-muted"
								/>
							))}
						</div>
					)}
					{list.error && (
						<p className="p-6 text-center text-sm text-destructive">
							Couldn&apos;t load notifications.
						</p>
					)}
					{!list.isLoading && !list.error && items.length === 0 && (
						<div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
							<Bell className="h-6 w-6 text-subtle" />
							<p className="text-sm font-medium">Nothing here yet</p>
							<p className="text-xs text-muted-foreground">
								Race invites, friend requests and badges show up here.
							</p>
						</div>
					)}
					{groups.map((group) => (
						<section key={group.label} className="py-1">
							<h3 className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-subtle">
								{group.label}
							</h3>
							<ul>
								{group.items.map((item) => (
									<li key={item.id}>
										<button
											type="button"
											onClick={() => {
												if (!item.readAt) markRead.mutate(item.id);
												setOpen(false);
												if (item.targetUrl) router.push(item.targetUrl);
											}}
											className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-accent"
										>
											<span
												className={cn(
													"mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
													iconTone[item.type],
												)}
											>
												{icon[item.type]}
											</span>
											<span className="min-w-0 flex-1">
												<span
													className={cn(
														"block text-sm",
														item.readAt
															? "text-muted-foreground"
															: "font-medium text-foreground",
													)}
												>
													{item.title}
												</span>
												<span className="block text-[13px] leading-snug text-muted-foreground">
													{item.description}
												</span>
												<span className="mt-0.5 block text-xs text-subtle">
													{timeAgo(item.createdAt)}
												</span>
											</span>
											{!item.readAt && (
												<span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary">
													<span className="sr-only">unread</span>
												</span>
											)}
										</button>
									</li>
								))}
							</ul>
						</section>
					))}
				</div>
			</SheetContent>
		</Sheet>
	);
};
