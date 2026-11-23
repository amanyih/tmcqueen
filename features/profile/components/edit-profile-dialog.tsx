"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { useState } from "react";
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
import { patch } from "@/lib/api-client";
import { useAuthStore } from "@/store";
import type { User } from "@/types";
import type { ProfileData } from "../types";

export function EditProfileDialog({ data }: { data: ProfileData | null }) {
	const [open, setOpen] = useState(false);
	const [form, setForm] = useState({
		displayName: data?.displayName ?? "",
		bio: data?.bio ?? "",
		avatar: data?.avatar ?? "",
	});
	const queryClient = useQueryClient();
	const login = useAuthStore((s) => s.login);
	const user = useAuthStore((s) => s.user);

	const save = useMutation({
		mutationFn: () => patch<typeof form, ProfileData>("/user-data/me", form),
		onSuccess: (updated) => {
			void queryClient.invalidateQueries({ queryKey: ["me"] });
			if (user)
				login({ ...user, UserData: { ...user.UserData, ...updated } } as User);
			toast.success("Profile updated");
			setOpen(false);
		},
		onError: (error) =>
			toast.error("Could not save your profile", {
				description: error.message,
			}),
	});

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (next) {
					setForm({
						displayName: data?.displayName ?? "",
						bio: data?.bio ?? "",
						avatar: data?.avatar ?? "",
					});
				}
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
						save.mutate();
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
						<Button type="submit" disabled={save.isPending}>
							{save.isPending ? "Saving..." : "Save"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
