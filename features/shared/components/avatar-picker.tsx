"use client";

import { useQueryClient } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { patch } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { AVATAR_ICONS, AVATAR_KEYS, UserAvatar } from "./user-avatar";

/** A grid of built-in avatars (icons first: they make better cars). */
export function AvatarGrid({
	name,
	value,
	onPick,
	disabled,
}: {
	name: string;
	value?: string;
	onPick: (avatar: string) => void;
	disabled?: boolean;
}) {
	const keys = [
		...AVATAR_KEYS.filter((k) => AVATAR_ICONS[k]),
		...AVATAR_KEYS.filter((k) => !AVATAR_ICONS[k]),
	];
	return (
		<div className="grid grid-cols-7 gap-1.5">
			{keys.map((key) => {
				const avatar = `preset:${key}`;
				const active = value === avatar;
				return (
					<button
						key={key}
						type="button"
						disabled={disabled}
						aria-label={`${AVATAR_ICONS[key]?.label ?? key} avatar`}
						aria-pressed={active}
						onClick={() => onPick(avatar)}
						className={cn(
							"rounded-full ring-offset-2 ring-offset-popover transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
							active && "ring-2 ring-primary",
						)}
					>
						<UserAvatar name={name} avatar={avatar} className="h-8 w-8" />
					</button>
				);
			})}
		</div>
	);
}

/** "Choose your avatar": change it on the spot (e.g. in a race lobby). */
export function ChooseAvatar({
	name,
	avatar,
	className,
}: {
	name: string;
	avatar?: string;
	className?: string;
}) {
	const queryClient = useQueryClient();
	const [open, setOpen] = useState(false);
	const [saving, setSaving] = useState(false);
	const pick = async (next: string) => {
		setSaving(true);
		try {
			await patch("/user-data/me", { avatar: next });
			void queryClient.invalidateQueries({ queryKey: ["me"] });
			setOpen(false);
		} catch {
			toast.error("Couldn't change your avatar");
		} finally {
			setSaving(false);
		}
	};
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger
				className={cn(
					"inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
					className,
				)}
			>
				<UserRound className="h-3.5 w-3.5" />
				Choose your avatar
			</PopoverTrigger>
			<PopoverContent align="start" className="w-auto p-3">
				<p className="mb-2 text-xs font-medium text-muted-foreground">
					Your avatar on the track
				</p>
				<AvatarGrid
					name={name}
					value={avatar}
					onPick={pick}
					disabled={saving}
				/>
			</PopoverContent>
		</Popover>
	);
}
