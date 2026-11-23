"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { patch } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";

/**
 * Your name in the lobby, editable in place (guests too). Saved to your
 * profile; everyone in the room sees the change.
 */
export function RacerName({
	name,
	className,
}: {
	name: string;
	className?: string;
}) {
	const queryClient = useQueryClient();
	const [editing, setEditing] = useState(false);
	const [value, setValue] = useState(name);
	const [saving, setSaving] = useState(false);
	useEffect(() => setValue(name), [name]);

	const save = async () => {
		const next = value.trim();
		setEditing(false);
		if (!next || next === name) {
			setValue(name);
			return;
		}
		setSaving(true);
		try {
			await patch("/user-data/me", { displayName: next.slice(0, 32) });
			// Keep the guest/user copy in the store in step.
			const { guest, setGuest } = useAuthStore.getState();
			if (guest) setGuest({ ...guest, displayName: next } as typeof guest);
			void queryClient.invalidateQueries({ queryKey: ["me"] });
		} catch {
			toast.error("Couldn't change your name");
			setValue(name);
		} finally {
			setSaving(false);
		}
	};

	if (editing) {
		return (
			<form
				className={cn("flex min-w-0 items-center gap-1", className)}
				onSubmit={(e) => {
					e.preventDefault();
					void save();
				}}
			>
				<input
					// biome-ignore lint/a11y/noAutofocus: opened on purpose by the user
					autoFocus
					aria-label="Your name"
					value={value}
					maxLength={32}
					onChange={(e) => setValue(e.target.value)}
					onBlur={() => void save()}
					onKeyDown={(e) => {
						if (e.key === "Escape") {
							setValue(name);
							setEditing(false);
						}
					}}
					className="h-7 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				/>
				<button
					type="submit"
					aria-label="Save name"
					className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
				>
					<Check className="h-3.5 w-3.5" />
				</button>
			</form>
		);
	}
	return (
		<button
			type="button"
			onClick={() => setEditing(true)}
			disabled={saving}
			title="Change your name"
			className={cn(
				"group inline-flex min-w-0 items-center gap-1.5 rounded-md text-left font-medium hover:text-primary",
				className,
			)}
		>
			<span className="truncate">{value}</span>
			<Pencil
				className="h-3 w-3 shrink-0 text-subtle group-hover:text-primary"
				aria-hidden
			/>
			<span className="sr-only">(change your name)</span>
		</button>
	);
}
