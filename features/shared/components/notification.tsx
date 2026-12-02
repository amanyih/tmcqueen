"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { get, patch } from "@/lib/api-client";
import { createHudsonSocket } from "@/lib/hudson-socket";
import { cn } from "@/lib/utils";
import { notificationKind } from "../lib/notification-kinds";
import {
	ACTION_TOAST_MS,
	ActionRow,
	type NotificationItem,
	NotificationToast,
	useNotificationActions,
} from "./notification-actions";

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

type Tab = "all" | "unread";

/** Bell with a live unread count; opens an anchored panel. */
export const Notification = () => {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [tab, setTab] = useState<Tab>("all");
	const queryClient = useQueryClient();
	const list = useQuery({
		queryKey: ["notifications"],
		queryFn: () => get<NotificationItem[]>("/notification?limit=30"),
		refetchOnWindowFocus: true,
	});
	const { dismiss } = useNotificationActions();

	// Notifications already seen in this tab: anything else that arrives is
	// new and pops up (with its buttons, if it asks for an answer).
	const seen = useRef<Set<string> | null>(null);
	const openRef = useRef(open);
	openRef.current = open;
	useEffect(() => {
		const items = list.data;
		if (!items) return;
		if (!seen.current) {
			seen.current = new Set(items.map((i) => i.id));
			return;
		}
		for (const item of items) {
			if (seen.current.has(item.id)) continue;
			seen.current.add(item.id);
			if (item.readAt || openRef.current) continue;
			const needsAnswer = item.action?.state === "pending";
			toast.custom(
				(t) => (
					<NotificationToast item={item} onClose={() => toast.dismiss(t)} />
				),
				{
					id: item.id,
					duration: needsAnswer ? ACTION_TOAST_MS : 6_000,
					// The card is NotificationToast itself: drop the default frame.
					className:
						"!border-0 !bg-transparent !p-0 !shadow-none !backdrop-blur-none before:!hidden",
				},
			);
		}
	}, [list.data]);

	// Server pushes a ping whenever our notifications change.
	useEffect(() => {
		const socket = createHudsonSocket("notifications");
		socket.on("notification:changed", () => {
			void queryClient.invalidateQueries({ queryKey: ["notifications"] });
			void queryClient.invalidateQueries({ queryKey: ["me"] });
			void queryClient.invalidateQueries({ queryKey: ["friends"] });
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
	const visible = tab === "unread" ? items.filter((i) => !i.readAt) : items;
	const groups = [
		{ label: "Today", items: visible.filter((i) => isToday(i.createdAt)) },
		{ label: "Earlier", items: visible.filter((i) => !isToday(i.createdAt)) },
	].filter((g) => g.items.length);

	const go = (item: NotificationItem) => {
		if (!item.readAt) markRead.mutate(item.id);
		setOpen(false);
		if (item.targetUrl) router.push(item.targetUrl);
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					className="relative"
					aria-label={
						unread ? `Notifications (${unread} unread)` : "Notifications"
					}
					data-tour="notifications"
				>
					<Bell className="h-[1.05rem] w-[1.05rem]" />
					{unread > 0 && (
						<span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground ring-2 ring-background">
							{unread > 9 ? "9+" : unread}
						</span>
					)}
				</Button>
			</PopoverTrigger>

			<PopoverContent
				align="end"
				sideOffset={10}
				className="flex max-h-[min(32rem,calc(100vh-5rem))] w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-xl p-0 shadow-2xl shadow-black/15 sm:w-[24rem]"
				aria-label="Notifications"
			>
				<div className="flex items-center justify-between gap-2 border-b px-4 py-3">
					<div className="flex items-center gap-1">
						{(
							[
								["all", "All"],
								["unread", `Unread${unread ? ` ${unread}` : ""}`],
							] as const
						).map(([key, label]) => (
							<button
								key={key}
								type="button"
								onClick={() => setTab(key)}
								aria-pressed={tab === key}
								className={cn(
									"h-7 rounded-md px-2.5 text-[13px] transition-colors",
									tab === key
										? "bg-secondary font-medium text-foreground"
										: "text-muted-foreground hover:text-foreground",
								)}
							>
								{label}
							</button>
						))}
					</div>
					<Button
						variant="ghost"
						size="sm"
						className="-mr-2 h-7"
						disabled={unread === 0 || markAll.isPending}
						onClick={() => markAll.mutate()}
					>
						Mark all as read
					</Button>
				</div>

				<div className="flex-1 overflow-y-auto p-1.5">
					{list.isLoading && (
						<div className="space-y-1.5 p-2">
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
					{!list.isLoading && !list.error && visible.length === 0 && (
						<div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
							<Bell className="h-6 w-6 text-subtle" />
							<p className="text-sm font-medium">
								{tab === "unread" ? "You're all caught up" : "Nothing here yet"}
							</p>
							<p className="text-xs text-muted-foreground">
								Race invites, friend requests and badges show up here.
							</p>
						</div>
					)}
					{groups.map((group) => (
						<section key={group.label}>
							<h3 className="px-2.5 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-subtle">
								{group.label}
							</h3>
							<ul>
								{group.items.map((item) => {
									const kind = notificationKind(item.kind);
									const Icon = kind.icon;
									return (
										<li
											key={item.id}
											className="group relative flex items-start gap-3 rounded-lg px-2.5 py-2.5 transition-colors hover:bg-accent"
										>
											<span
												className={cn(
													"mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
													kind.tone,
												)}
												data-kind={item.kind ?? "info"}
											>
												<Icon className="h-4 w-4" aria-hidden />
											</span>
											<span className="min-w-0 flex-1">
												<button
													type="button"
													onClick={() => go(item)}
													className="block w-full text-left after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
												>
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
												</button>
												<span className="mt-1 flex items-center gap-2">
													<span className="text-xs text-subtle">
														{kind.label} · {timeAgo(item.createdAt)}
													</span>
												</span>
												<ActionRow item={item} className="mt-2" />
											</span>
											<span className="flex shrink-0 flex-col items-center gap-2">
												<button
													type="button"
													onClick={() => dismiss.mutate(item.id)}
													aria-label={`Dismiss "${item.title}"`}
													title="Dismiss"
													className="relative z-10 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground opacity-100 transition-opacity hover:bg-background hover:text-foreground focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
												>
													<X className="h-3.5 w-3.5" />
												</button>
												{!item.readAt && (
													<span className="h-1.5 w-1.5 rounded-full bg-primary">
														<span className="sr-only">unread</span>
													</span>
												)}
											</span>
										</li>
									);
								})}
							</ul>
						</section>
					))}
				</div>
			</PopoverContent>
		</Popover>
	);
};
