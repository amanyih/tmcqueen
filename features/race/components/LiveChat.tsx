"use client";

import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui/input";
import type { Ack, RaceMessage } from "../types";

type Props = {
	messages: RaceMessage[];
	meId?: string;
	canChat: boolean;
	onSend: (content: string) => Promise<Ack<RaceMessage>>;
};

export const LiveChat = ({ messages, meId, canChat, onSend }: Props) => {
	const [content, setContent] = useState("");
	const [sending, setSending] = useState(false);
	const listRef = useRef<HTMLDivElement>(null);

	// biome-ignore lint/correctness/useExhaustiveDependencies: scroll when messages change
	useEffect(() => {
		listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
	}, [messages.length]);

	const send = async () => {
		const text = content.trim();
		if (!text || sending) return;
		setSending(true);
		const ack = await onSend(text);
		setSending(false);
		if (ack.ok) setContent("");
		else toast.error("Message not sent", { description: ack.error });
	};

	return (
		<section className="flex h-72 flex-col gap-3 rounded-xl border bg-card p-4 lg:h-[min(70vh,32rem)]">
			<h2 className="text-xs font-medium uppercase tracking-wider text-subtle">
				Chat
			</h2>
			<div
				ref={listRef}
				className="-mx-1 flex-1 space-y-2 overflow-y-auto px-1"
				aria-live="polite"
			>
				{messages.length === 0 && (
					<p className="text-sm text-muted-foreground">
						No messages yet. Say good luck!
					</p>
				)}
				{messages.map((message) => (
					<p key={message.id} className="text-sm break-words">
						<span
							className={
								message.senderId === meId
									? "font-semibold text-primary"
									: "font-semibold"
							}
						>
							{message.displayName}:
						</span>{" "}
						{message.content}
					</p>
				))}
			</div>
			<form
				className="flex gap-2"
				onSubmit={(event) => {
					event.preventDefault();
					void send();
				}}
			>
				<Input
					placeholder={canChat ? "Say something..." : "Join the race to chat"}
					value={content}
					maxLength={500}
					disabled={!canChat}
					aria-label="Chat message"
					onChange={(event) => setContent(event.target.value)}
				/>
				<Button
					type="submit"
					size="icon"
					aria-label="Send message"
					disabled={!canChat || sending || !content.trim()}
				>
					<Send className="h-4 w-4" />
				</Button>
			</form>
		</section>
	);
};
