"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ImageIcon, Pencil } from "lucide-react";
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
import {
	AVATAR_ICONS,
	AVATAR_KEYS,
	UserAvatar,
} from "@/features/shared/components/user-avatar";
import { get, patch } from "@/lib/api-client";
import { cn } from "@/lib/utils";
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

function Counter({ value, max }: { value: string; max: number }) {
	return (
		<span
			className={cn(
				"font-mono text-[11px] tabular-nums",
				value.length > max * 0.9 ? "text-error" : "text-subtle",
			)}
		>
			{value.length}/{max}
		</span>
	);
}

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
	const [imageMode, setImageMode] = useState(false);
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

	const start = initial();
	const dirty =
		normalize(form.username) !== start.username ||
		form.displayName !== start.displayName ||
		form.bio !== start.bio ||
		form.avatar !== start.avatar;
	const imageInvalid =
		form.avatar !== "" &&
		!form.avatar.startsWith("preset:") &&
		!/^https:\/\/\S+$/.test(form.avatar);
	const blocked =
		availability === "taken" ||
		availability === "invalid" ||
		availability === "checking" ||
		!form.displayName.trim() ||
		imageInvalid;
	const name = form.displayName.trim() || normalize(form.username) || "Racer";

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (next) {
					const values = initial();
					setForm(values);
					setImageMode(
						values.avatar !== "" && !values.avatar.startsWith("preset:"),
					);
				}
				setOpen(next);
			}}
		>
			<DialogTrigger asChild>
				<Button variant="outline">
					<Pencil className="mr-2 h-4 w-4" /> Edit profile
				</Button>
			</DialogTrigger>
			<DialogContent className="max-h-[92vh] gap-0 overflow-hidden p-0 sm:max-w-3xl">
				<form
					onSubmit={(event) => {
						event.preventDefault();
						if (!blocked && dirty) save.mutate();
					}}
					className="grid max-h-[92vh] md:grid-cols-[17rem_minmax(0,1fr)]"
				>
					{/* Live preview */}
					<aside className="dark relative hidden overflow-hidden bg-[#0c0b0b] p-6 text-white md:flex md:flex-col">
						<div
							aria-hidden
							className="absolute inset-x-0 top-0 h-24 bg-[repeating-linear-gradient(115deg,hsl(var(--primary)/0.35)_0_12px,transparent_12px_30px)]"
						/>
						<div className="relative mt-10 space-y-4">
							<UserAvatar
								name={name}
								avatar={imageInvalid ? "" : form.avatar}
								className="h-20 w-20 ring-4 ring-[#0c0b0b] [&>span]:text-2xl"
							/>
							<div>
								<p className="truncate text-xl font-semibold">{name}</p>
								<p className="truncate text-sm text-white/55">
									@{normalize(form.username) || "username"}
								</p>
							</div>
							<p className="whitespace-pre-line break-words text-sm text-white/80">
								{form.bio || (
									<span className="text-white/35">Your bio shows here.</span>
								)}
							</p>
						</div>
						<p className="relative mt-auto pt-6 text-xs text-white/40">
							Live preview — this is how other racers see you.
						</p>
					</aside>

					<div className="flex min-h-0 flex-col">
						<DialogHeader className="border-b px-6 py-5 text-left">
							<DialogTitle>Edit profile</DialogTitle>
							<DialogDescription>
								Your name, handle, picture and a line about you.
							</DialogDescription>
						</DialogHeader>

						<div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
							<fieldset className="space-y-3">
								<legend className="mb-2 text-sm font-medium">Avatar</legend>
								<div className="grid grid-cols-7 gap-2">
									<button
										type="button"
										aria-label="Initials only"
										aria-pressed={form.avatar === "" && !imageMode}
										onClick={() => {
											setImageMode(false);
											setForm({ ...form, avatar: "" });
										}}
										className={cn(
											"rounded-full ring-offset-2 ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
											form.avatar === "" && !imageMode && "ring-2 ring-primary",
										)}
									>
										<UserAvatar name={name} className="h-10 w-10" />
									</button>
									{AVATAR_KEYS.map((key) => {
										const value = `preset:${key}`;
										const active = form.avatar === value;
										return (
											<button
												key={key}
												type="button"
												aria-label={`${AVATAR_ICONS[key]?.label ?? key} avatar`}
												aria-pressed={active}
												onClick={() => {
													setImageMode(false);
													setForm({ ...form, avatar: value });
												}}
												className={cn(
													"rounded-full ring-offset-2 ring-offset-background transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
													active && "ring-2 ring-primary",
												)}
											>
												<UserAvatar
													name={name}
													avatar={value}
													className="h-10 w-10"
												/>
											</button>
										);
									})}
								</div>
								{imageMode ? (
									<div className="space-y-1.5">
										<Input
											id="avatar"
											type="url"
											aria-label="Avatar image URL"
											placeholder="https://…"
											value={
												form.avatar.startsWith("preset:") ? "" : form.avatar
											}
											onChange={(e) =>
												setForm({ ...form, avatar: e.target.value.trim() })
											}
											aria-invalid={imageInvalid}
										/>
										{imageInvalid && (
											<p className="text-xs text-destructive">
												Use an https image link.
											</p>
										)}
									</div>
								) : (
									<Button
										type="button"
										variant="ghost"
										size="sm"
										className="-ml-2"
										onClick={() => {
											setImageMode(true);
											if (form.avatar.startsWith("preset:"))
												setForm({ ...form, avatar: "" });
										}}
									>
										<ImageIcon className="mr-1.5 h-3.5 w-3.5" />
										Use an image link instead
									</Button>
								)}
							</fieldset>

							<div className="grid gap-4 sm:grid-cols-2">
								<div className="grid gap-1.5">
									<div className="flex items-center justify-between">
										<Label htmlFor="displayName">Display name</Label>
										<Counter value={form.displayName} max={32} />
									</div>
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
								<div className="grid gap-1.5">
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
											onChange={(e) =>
												setForm({ ...form, username: e.target.value })
											}
										/>
										{availability === "available" && (
											<Check className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-success" />
										)}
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
							</div>

							<div className="grid gap-1.5">
								<div className="flex items-center justify-between">
									<Label htmlFor="bio">Bio</Label>
									<Counter value={form.bio} max={280} />
								</div>
								<textarea
									id="bio"
									maxLength={280}
									rows={3}
									placeholder="Chasing 100 wpm, one lap at a time."
									value={form.bio}
									onChange={(e) => setForm({ ...form, bio: e.target.value })}
									className="resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/20"
								/>
							</div>
						</div>

						<DialogFooter className="flex-row items-center justify-between gap-2 border-t bg-surface px-6 py-4 sm:justify-between">
							<span className="text-xs text-muted-foreground">
								{dirty ? "Unsaved changes" : "No changes yet"}
							</span>
							<div className="flex gap-2">
								<Button
									type="button"
									variant="ghost"
									onClick={() => setOpen(false)}
								>
									Cancel
								</Button>
								<Button
									type="submit"
									disabled={save.isPending || blocked || !dirty}
								>
									{save.isPending ? "Saving..." : "Save changes"}
								</Button>
							</div>
						</DialogFooter>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
