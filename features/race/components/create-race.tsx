"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { languages, subModesByMode } from "@/features/practice/search-params";
import { post } from "@/lib/api-client";
import type { RaceProfile, RaceState } from "../types";
import { Invite } from "./invite";

const initialForm = {
	name: "",
	description: "",
	subMode: 25,
	language: "english",
	hasNumbers: false,
	hasPunctuation: false,
	isPublic: true,
};

export const CreateRace = () => {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [form, setForm] = useState(initialForm);
	const [invited, setInvited] = useState<RaceProfile[]>([]);

	const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
		setForm((prev) => ({ ...prev, [key]: value }));

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		setLoading(true);
		setError(null);
		try {
			const race = await post<object, RaceState>("/race", {
				...form,
				description: form.description || undefined,
				invitedUsers: invited.map((user) => user.id),
			});
			setOpen(false);
			setForm(initialForm);
			setInvited([]);
			router.push(`/typing/race/${race.id}`);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not create race.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button size="lg">Create race</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-lg">
				<form onSubmit={handleSubmit}>
					<DialogHeader>
						<DialogTitle className="text-2xl text-primary">
							Create a race
						</DialogTitle>
						<DialogDescription>
							Set it up, share the link or invite players, then start when
							everyone is in.
						</DialogDescription>
					</DialogHeader>

					<div className="mt-4 space-y-4">
						<div className="grid gap-2">
							<Label htmlFor="race-name">Name</Label>
							<Input
								id="race-name"
								required
								maxLength={60}
								value={form.name}
								onChange={(e) => set("name", e.target.value)}
								placeholder="e.g. Piston Cup"
							/>
						</div>

						<div className="grid gap-2">
							<Label htmlFor="race-description">Description (optional)</Label>
							<Input
								id="race-description"
								maxLength={200}
								value={form.description}
								onChange={(e) => set("description", e.target.value)}
							/>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="grid gap-2">
								<Label>Length (words)</Label>
								<ToggleGroup
									type="single"
									value={String(form.subMode)}
									onValueChange={(v) => v && set("subMode", Number(v))}
									className="justify-start"
								>
									{subModesByMode.words.map((count) => (
										<ToggleGroupItem
											key={count}
											value={String(count)}
											aria-label={`${count} words`}
											className="border border-border"
										>
											{count}
										</ToggleGroupItem>
									))}
								</ToggleGroup>
							</div>
							<div className="grid gap-2">
								<Label htmlFor="race-language">Language</Label>
								<select
									id="race-language"
									value={form.language}
									onChange={(e) => set("language", e.target.value)}
									className="h-10 rounded-md border border-input bg-background px-3 text-sm"
								>
									{languages.map((lang) => (
										<option key={lang.value} value={lang.value}>
											{lang.label}
										</option>
									))}
								</select>
							</div>
						</div>

						<div className="flex flex-wrap gap-x-6 gap-y-3">
							{(
								[
									["hasPunctuation", "Punctuation"],
									["hasNumbers", "Numbers"],
									["isPublic", "Public (anyone can join)"],
								] as const
							).map(([key, label]) => (
								<div key={key} className="flex items-center gap-2">
									<Checkbox
										id={key}
										checked={form[key]}
										onCheckedChange={(checked) => set(key, checked === true)}
									/>
									<Label htmlFor={key}>{label}</Label>
								</div>
							))}
						</div>

						<div className="grid gap-2">
							<Label>Invite players</Label>
							<Invite value={invited} onChange={setInvited} />
						</div>

						{error && <p className="text-sm text-destructive">{error}</p>}
					</div>

					<DialogFooter className="mt-6">
						<Button type="submit" disabled={loading || !form.name.trim()}>
							{loading ? "Creating..." : "Create race"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
};
