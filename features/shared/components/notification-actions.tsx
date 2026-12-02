"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { del, post } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { notificationKind } from "../lib/notification-kinds";

/** Where an actionable notification stands (worked out by the server). */
export type ActionState =
	| "pending"
	| "accepted"
	| "declined"
	| "joined"
	| "expired";

export type NotificationItem = {
	id: string;
	title: string;
	description: string;
	type: "INFO" | "SUCCESS" | "ALERT";
	/** What it's about (see NOTIFICATION_KINDS). */
	kind?: string;
	targetUrl: string | null;
	readAt: string | null;
	createdAt: string;
	/** Friend requests and race invites: what can still be done. */
	action?: { type: "friend_request" | "race_invite"; state: ActionState };
};

/** How long a popup that needs an answer stays up (others: 6 s). */
export const ACTION_TOAST_MS = 60_000;

const LABELS = {
	friend_request: { yes: "Accept", no: "Decline" },
	race_invite: { yes: "Join", no: "Decline" },
} as const;

const OUTCOME: Record<
	"friend_request" | "race_invite",
	Partial<Record<ActionState, string>>
> = {
	friend_request: {
		accepted: "You're friends now",
		declined: "Declined",
	},
	race_invite: {
		joined: "You joined",
		declined: "Declined",
		expired: "Race already started",
	},
};

/** Accept / decline / dismiss, shared by the bell panel and the popups. */
export function useNotificationActions() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const refresh = () => {
		void queryClient.invalidateQueries({ queryKey: ["notifications"] });
		void queryClient.invalidateQueries({ queryKey: ["friends"] });
	};
	const respond = useMutation({
		mutationFn: ({
			item,
			answer,
		}: {
			item: NotificationItem;
			answer: "accept" | "decline";
		}) =>
			post<object, { state: ActionState; targetUrl?: string | null }>(
				`/notification/${item.id}/${answer}`,
				{},
			),
		onSuccess: (result, { item, answer }) => {
			refresh();
			if (answer === "accept" && item.action?.type === "race_invite") {
				router.push(result.targetUrl ?? item.targetUrl ?? "/typing/race");
			} else if (answer === "accept") {
				toast.success("Friend request accepted");
			}
		},
		onError: (error) => {
			refresh();
			toast.error("That didn't work", {
				description: error instanceof Error ? error.message : undefined,
			});
		},
	});
	const dismiss = useMutation({
		mutationFn: (id: string) => del(`/notification/${id}`),
		onSettled: refresh,
	});
	return { respond, dismiss };
}

/** The buttons (still pending) or what happened (done) for one item. */
export function ActionRow({
	item,
	onAnswered,
	className,
}: {
	item: NotificationItem;
	onAnswered?: () => void;
	className?: string;
}) {
	const { respond } = useNotificationActions();
	const action = item.action;
	if (!action) return null;
	if (action.state !== "pending") {
		const outcome = OUTCOME[action.type][action.state];
		return outcome ? (
			<span
				className={cn(
					"inline-flex items-center gap-1 text-xs text-muted-foreground",
					className,
				)}
			>
				{(action.state === "accepted" || action.state === "joined") && (
					<Check className="h-3 w-3 text-success" />
				)}
				{outcome}
			</span>
		) : null;
	}
	const labels = LABELS[action.type];
	const answer = (value: "accept" | "decline") => {
		respond.mutate({ item, answer: value });
		onAnswered?.();
	};
	return (
		<span className={cn("relative z-10 flex gap-1.5", className)}>
			<Button
				size="sm"
				className="h-7 px-3 text-xs"
				disabled={respond.isPending}
				onClick={() => answer("accept")}
			>
				{labels.yes}
			</Button>
			<Button
				size="sm"
				variant="outline"
				className="h-7 px-3 text-xs"
				disabled={respond.isPending}
				onClick={() => answer("decline")}
			>
				{labels.no}
			</Button>
		</span>
	);
}

/**
 * The popup for a new notification. One that asks for an answer gets its
 * buttons and stays a minute; all of them can be closed.
 */
export function NotificationToast({
	item,
	onClose,
}: {
	item: NotificationItem;
	onClose: () => void;
}) {
	const kind = notificationKind(item.kind);
	const Icon = kind.icon;
	return (
		// Sonner's toaster is already a live region.
		<div className="relative flex w-[min(22rem,calc(100vw-2rem))] items-start gap-3 overflow-hidden rounded-xl border bg-popover/95 py-3 pl-4 pr-9 font-sans text-popover-foreground shadow-lg shadow-black/10 backdrop-blur-md before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:rounded-r-full before:bg-primary">
			<span
				className={cn(
					"mt-px flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
					kind.tone,
				)}
			>
				<Icon className="h-4 w-4" aria-hidden />
			</span>
			<span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
				<span className="text-sm font-medium leading-snug">{item.title}</span>
				<span className="text-[13px] leading-snug text-muted-foreground">
					{item.description}
				</span>
				<ActionRow item={item} onAnswered={onClose} className="mt-2" />
			</span>
			<button
				type="button"
				onClick={onClose}
				aria-label="Dismiss"
				className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
			>
				<X className="h-3.5 w-3.5" />
			</button>
		</div>
	);
}
