"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { get, patch } from "@/lib/api-client";
import { useAuthStore } from "@/store";
import type { User } from "@/types";
import type { Profile, ProfileData } from "../types";

const USERNAME = /^[a-z0-9_]{3,20}$/;
const normalize = (value: string) =>
	value.trim().replace(/^@/, "").toLowerCase();

type Availability = "idle" | "checking" | "available" | "taken" | "invalid";

/** Debounced check of whether a username can be taken by the caller. */
function useUsernameAvailability(value: string, current: string) {
	const [state, setState] = useState<Availability>("idle");
	useEffect(() => {
		const username = normalize(value);
		if (username === current) {
			setState("idle");
			return;
		}
		if (!USERNAME.test(username)) {
			setState("invalid");
			return;
		}
		setState("checking");
		let active = true;
		const timer = setTimeout(() => {
			get<{ valid: boolean; available: boolean }>(
				`/user/username-available?u=${encodeURIComponent(username)}`,
			)
				.then((r) => {
					if (!active) return;
					setState(!r.valid ? "invalid" : r.available ? "available" : "taken");
				})
				.catch(() => active && setState("idle"));
		}, 300);
		return () => {
			active = false;
			clearTimeout(timer);
		};
	}, [value, current]);
	return state;
}

const hint: Record<Availability, string> = {
	idle: "Friends find and invite you by this.",
	checking: "Checking…",
	available: "Available",
	taken: "That username is taken",
	invalid: "3–20 lowercase letters, numbers or underscores",
};

export function EditProfileDialog({ profile }: { profile: Profile }) {
	const data: ProfileData | null = profile.UserData;
	const initial = () => ({
		username: profile.username,
		displayName: data?.displayName ?? "",
		bio: data?.bio ?? "",
		avatar: data?.avatar ?? "",
	});
	const [open, setOpen] = useState(false);
	const [form, setForm] = useState(initial);
	const availability = useUsernameAvailability(form.username, profile.username);
	const queryClient = useQueryClient();
	const login = useAuthStore((s) => s.login);
	const user = useAuthStore((s) => s.user);

	const save = useMutation({
		mutationFn: async () => {
			const username = normalize(form.username);
			if (username !== profile.username) {
				await patch("/user/me/username", { username });
			}
			const { username: _ignored, ...rest } = form;
			const updated = await patch<typeof rest, ProfileData>(
				"/user-data/me",
				rest,
			);
			return { username, updated };
		},
		onSuccess: ({ username, updated }) => {
			void queryClient.invalidateQueries({ queryKey: ["me"] });
			if (user)
				login({
					...user,
					username,
					UserData: { ...user.UserData, ...updated },
				} as User);
			toast.success("Profile updated");
			setOpen(false);
		},
		onError: (error) =>
			toast.error("Could not save your profile", {
				description: error.message,
			}),
	});

	const blocked =
		availability === "taken" ||
		availability === "invalid" ||
		availability === "checking";

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (next) setForm(initial());
				setOpen(next);
			}}
		>
			<DialogTrigger asChild>
				<Button variant="outline">
					<Pencil className="mr-2 h-4 w-4" /> Edit profile
				</Button>
			</DialogTrigger>
			<DialogContent>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						if (!blocked) save.mutate();
					}}
					className="space-y-4"
				>
					<DialogHeader>
						<DialogTitle>Edit profile</DialogTitle>
						<DialogDescription>
							This is how other racers see you.
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-2">
						<Label htmlFor="username">Username</Label>
						<div className="relative">
							<span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
								@
							</span>
							<Input
								id="username"
								className="pl-7"
								maxLength={21}
								autoCapitalize="none"
								autoCorrect="off"
								spellCheck={false}
								value={form.username}
								aria-describedby="username-hint"
								aria-invalid={
									availability === "taken" || availability === "invalid"
								}
								onChange={(e) => setForm({ ...form, username: e.target.value })}
							/>
						</div>
						<p
							id="username-hint"
							aria-live="polite"
							className={
								availability === "taken" || availability === "invalid"
									? "text-xs text-destructive"
									: availability === "available"
										? "text-xs text-success"
										: "text-xs text-muted-foreground"
							}
						>
							{hint[availability]}
						</p>
					</div>
					<div className="grid gap-2">
						<Label htmlFor="displayName">Display name</Label>
						<Input
							id="displayName"
							required
							maxLength={32}
							value={form.displayName}
							onChange={(e) =>
								setForm({ ...form, displayName: e.target.value })
							}
						/>
					</div>
					<div className="grid gap-2">
						<Label htmlFor="bio">Bio</Label>
						<textarea
							id="bio"
							maxLength={280}
							rows={3}
							value={form.bio}
							onChange={(e) => setForm({ ...form, bio: e.target.value })}
							className="rounded-md border border-input bg-background px-3 py-2 text-sm"
						/>
					</div>
					<div className="grid gap-2">
						<Label htmlFor="avatar">Avatar image URL (https)</Label>
						<Input
							id="avatar"
							type="url"
							placeholder="https://..."
							value={form.avatar}
							onChange={(e) => setForm({ ...form, avatar: e.target.value })}
						/>
					</div>
					<DialogFooter>
						<Button type="submit" disabled={save.isPending || blocked}>
							{save.isPending ? "Saving..." : "Save"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
