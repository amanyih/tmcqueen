"use client";

import { Check, Pencil, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { patch } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const MAX = 24;

/**
 * Your name in this race, editable in place (guests too). It's only for
 * this race: everyone in the room sees it, your profile name stays as it is.
 */
export function RacerName({
	raceId,
	name,
	profileName,
	className,
}: {
	raceId: string;
	/** What you're called in this race now. */
	name: string;
	/** Your profile name, when this race uses a different one. */
	profileName?: string;
	className?: string;
}) {
	const [editing, setEditing] = useState(false);
	const [value, setValue] = useState(name);
	const [saving, setSaving] = useState(false);
	useEffect(() => setValue(name), [name]);
	const profile = profileName ?? name;

	const save = async (next: string) => {
		setEditing(false);
		const clean = next.trim();
		if (clean === name || (!clean && !profileName)) {
			setValue(name);
			return;
		}
		setSaving(true);
		try {
			// The room's next state carries the new name.
			await patch(`/race/${raceId}/name`, { name: clean.slice(0, MAX) });
		} catch {
			toast.error("Couldn't change your name for this race");
			setValue(name);
		} finally {
			setSaving(false);
		}
	};

	if (editing) {
		return (
			<form
				className={cn("min-w-0 flex-1 space-y-1", className)}
				onSubmit={(e) => {
					e.preventDefault();
					void save(value);
				}}
			>
				<div className="flex min-w-0 items-center gap-1">
					<input
						// biome-ignore lint/a11y/noAutofocus: opened on purpose by the user
						autoFocus
						aria-label="Your name in this race"
						aria-describedby={`race-name-hint-${raceId}`}
						value={value}
						maxLength={MAX}
						onChange={(e) => setValue(e.target.value)}
						onBlur={() => void save(value)}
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
				</div>
				<p
					id={`race-name-hint-${raceId}`}
					className="text-[11px] leading-snug text-muted-foreground"
				>
					Only for this race. Your profile name stays{" "}
					<span className="font-medium text-foreground">{profile}</span>.
				</p>
			</form>
		);
	}
	return (
		<span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
			<button
				type="button"
				onClick={() => setEditing(true)}
				disabled={saving}
				title="Change your name for this race only"
				className="group inline-flex min-w-0 items-center gap-1.5 rounded-md text-left font-medium hover:text-primary"
			>
				<span className="truncate">{value}</span>
				<Pencil
					className="h-3 w-3 shrink-0 text-subtle group-hover:text-primary"
					aria-hidden
				/>
				<span className="sr-only">(change your name for this race only)</span>
			</button>
			{profileName && (
				<button
					type="button"
					onClick={() => void save("")}
					disabled={saving}
					title={`Use your profile name (${profileName})`}
					className="inline-flex shrink-0 items-center gap-0.5 rounded bg-muted px-1 py-px text-[10px] uppercase tracking-wider text-subtle hover:text-foreground"
				>
					<RotateCcw className="h-2.5 w-2.5" aria-hidden />
					race name
				</button>
			)}
		</span>
	);
}

/** Marks someone else's race-only name, with their profile name on hover. */
export function RaceNameTag({ profileName }: { profileName?: string }) {
	if (!profileName) return null;
	return (
		<span
			title={`Name for this race. Profile name: ${profileName}`}
			className="shrink-0 rounded bg-muted px-1 py-px text-[10px] uppercase tracking-wider text-subtle"
		>
			race name
		</span>
	);
}
