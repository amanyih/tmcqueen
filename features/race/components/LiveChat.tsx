"use client";

import { Send } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { get, post } from "@/lib/api-client";

type Message = {
	id: string;
	content: string;
	senderId: string;
	createdAt: string;
};

export const LiveChat = ({ raceId }: { raceId: string }) => {
	const [messages, setMessages] = useState<Message[]>([]);
	const [content, setContent] = useState("");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const loadMessages = useCallback(async () => {
		setLoading(true);
		try {
			setMessages(await get<Message[]>(`/race/${raceId}/messages`));
			setError(null);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not load chat.");
		} finally {
			setLoading(false);
		}
	}, [raceId]);

	useEffect(() => {
		void loadMessages();
	}, [loadMessages]);

	const sendMessage = async () => {
		if (!content.trim()) {
			return;
		}

		try {
			await post(`/race/${raceId}/messages`, { content });
			setContent("");
			await loadMessages();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not send message.");
		}
	};

	return (
		<aside className="col-span-2">
			<h2 className="text-2xl font-bold text-primary mb-4">Live Chat</h2>
			<div className="bg-card rounded-lg shadow p-4 flex flex-col gap-2 h-[400px]">
				<ScrollArea className="flex-1 border p-2 rounded-md">
					<div className="space-y-2">
						{loading && (
							<p className="text-sm text-muted-foreground">Loading chat...</p>
						)}
						{!loading && messages.length === 0 && (
							<p className="text-sm text-muted-foreground">No messages yet.</p>
						)}
						{messages.map((message) => (
							<p key={message.id} className="text-sm">
								<span className="font-semibold">
									{message.senderId.slice(0, 8)}:
								</span>{" "}
								{message.content}
							</p>
						))}
					</div>
				</ScrollArea>
				{error && <p className="text-xs text-destructive">{error}</p>}
				<div className="flex gap-2">
					<Input
						placeholder="Type a message..."
						value={content}
						onChange={(event) => setContent(event.target.value)}
						onKeyDown={(event) => {
							if (event.key === "Enter") {
								void sendMessage();
							}
						}}
					/>
					<Button onClick={sendMessage} size="icon" aria-label="Send message">
						<Send className="h-4 w-4" />
					</Button>
				</div>
			</div>
		</aside>
	);
};
