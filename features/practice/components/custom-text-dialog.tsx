"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	CUSTOM_MAX_CHARS,
	normalizeCustomText,
	readCustomText,
	saveCustomText,
} from "../lib/custom-text";

/** Paste or write the text to practice on ("Your text" mode). */
export function CustomTextDialog() {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState("");
	const clean = normalizeCustomText(draft);
	const words = clean ? clean.split(" ").length : 0;

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (next) setDraft(readCustomText());
				setOpen(next);
			}}
		>
			<DialogTrigger asChild>
				<Button variant="outline" size="sm">
					<Pencil className="mr-2 h-3.5 w-3.5" /> Edit text
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Your text</DialogTitle>
					<DialogDescription>
						Paste a book passage, notes, code comments, anything you want to get
						faster at. It stays in this browser. Curly quotes and dashes become
						plain ones; line breaks become spaces.
					</DialogDescription>
				</DialogHeader>
				<textarea
					aria-label="Text to practice"
					value={draft}
					onChange={(e) => setDraft(e.target.value)}
					rows={10}
					maxLength={CUSTOM_MAX_CHARS * 2}
					placeholder="Paste or type your text here…"
					className="w-full resize-y rounded-lg border bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				/>
				<p className="text-xs text-muted-foreground">
					{words} words · {clean.length}/{CUSTOM_MAX_CHARS} characters
					{draft.length > 0 &&
						clean.length >= CUSTOM_MAX_CHARS &&
						" (the rest is cut off)"}
				</p>
				<DialogFooter>
					<Button variant="outline" onClick={() => setOpen(false)}>
						Cancel
					</Button>
					<Button
						disabled={words < 3}
						onClick={() => {
							saveCustomText(draft);
							setOpen(false);
						}}
					>
						Practice this text
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
