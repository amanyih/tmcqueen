"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bug, Lightbulb, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/features/shared/components/choice";
import { timeAgo } from "@/features/shared/components/notification";
import { get, patch } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type Status = "new" | "seen" | "done";
type Item = {
	id: string;
	kind: "bug" | "idea" | "other";
	message: string;
	page: string | null;
	email: string | null;
	userAgent: string | null;
	status: Status;
	createdAt: string;
	User: { username: string; UserData: { displayName: string } | null } | null;
};

const KIND = {
	bug: { icon: Bug, label: "Bug", tone: "bg-destructive/10 text-destructive" },
	idea: { icon: Lightbulb, label: "Idea", tone: "bg-gold/15 text-gold" },
	other: {
		icon: MessageCircle,
		label: "Other",
		tone: "bg-muted text-muted-foreground",
	},
};

/** Bug reports and ideas from "Report a bug or idea" (admins only). */
export default function FeedbackInboxPage() {
	const [status, setStatus] = useState<Status | "all">("new");
	const queryClient = useQueryClient();
	const list = useQuery({
		queryKey: ["feedback", status],
		queryFn: () => get<Item[]>(`/feedback?status=${status}`),
		retry: false,
	});
	const set = useMutation({
		mutationFn: ({ id, to }: { id: string; to: Status }) =>
			patch(`/feedback/${id}`, { status: to }),
		onSettled: () => queryClient.invalidateQueries({ queryKey: ["feedback"] }),
	});

	if (list.error) {
		return (
			<main className="container flex-grow py-16 text-center text-sm text-muted-foreground">
				The feedback inbox is for admins.{" "}
				<Link href="/" className="underline underline-offset-2">
					Back home
				</Link>
			</main>
		);
	}

	return (
		<main className="container max-w-4xl flex-grow space-y-5 py-8">
			<header className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">Feedback</h1>
					<p className="text-sm text-muted-foreground">
						Bug reports and ideas sent from the site.
					</p>
				</div>
				<Segmented
					label="Status"
					value={status}
					options={[
						{ value: "new" as const, label: "New" },
						{ value: "seen" as const, label: "Seen" },
						{ value: "done" as const, label: "Done" },
						{ value: "all" as const, label: "All" },
					]}
					onChange={setStatus}
				/>
			</header>

			{list.data?.length === 0 && (
				<p className="rounded-2xl border border-dashed p-10 text-center text-sm text-muted-foreground">
					Nothing here.
				</p>
			)}
			<ul className="space-y-3">
				{list.data?.map((item) => {
					const kind = KIND[item.kind] ?? KIND.other;
					const Icon = kind.icon;
					const who = item.User
						? `${item.User.UserData?.displayName ?? item.User.username} (@${item.User.username})`
						: "Signed out";
					return (
						<li key={item.id} className="rounded-2xl border bg-card p-4">
							<div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
								<span
									className={cn(
										"inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
										kind.tone,
									)}
								>
									<Icon className="h-3.5 w-3.5" /> {kind.label}
								</span>
								<span>{timeAgo(item.createdAt)}</span>
								{item.page && <span className="font-mono">{item.page}</span>}
								<span>· {who}</span>
								{item.email && (
									<a
										href={`mailto:${item.email}`}
										className="underline underline-offset-2"
									>
										{item.email}
									</a>
								)}
							</div>
							<p className="mt-2 whitespace-pre-wrap text-sm">{item.message}</p>
							{item.userAgent && (
								<p className="mt-2 truncate text-[11px] text-subtle">
									{item.userAgent}
								</p>
							)}
							<div className="mt-3 flex gap-2">
								{item.status !== "seen" && item.status !== "done" && (
									<Button
										size="sm"
										variant="outline"
										onClick={() => set.mutate({ id: item.id, to: "seen" })}
									>
										Mark seen
									</Button>
								)}
								{item.status !== "done" ? (
									<Button
										size="sm"
										onClick={() => set.mutate({ id: item.id, to: "done" })}
									>
										Done
									</Button>
								) : (
									<Button
										size="sm"
										variant="outline"
										onClick={() => set.mutate({ id: item.id, to: "new" })}
									>
										Reopen
									</Button>
								)}
							</div>
						</li>
					);
				})}
			</ul>
		</main>
	);
}
