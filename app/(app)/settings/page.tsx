"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { subModesByMode } from "@/features/practice/search-params";
import { useRaceSound } from "@/features/race/lib/sound";
import { ChipSwitch, Segmented } from "@/features/shared/components/choice";
import {
	applyColorScheme,
	COLOR_SCHEMES,
	type ColorScheme,
	readColorScheme,
} from "@/features/shared/theme/color-schemes";
import {
	type ThemeMode,
	useThemePreference,
} from "@/features/shared/theme/use-theme-preference";
import { useMounted } from "@/hooks/use-mounted";
import { get, patch } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";

type UserConfig = {
	theme: "LIGHT" | "DARK" | "SYSTEM";
	mode: "TIME" | "WORDS";
	time: number;
	words: number;
};

function Section({
	title,
	description,
	children,
}: {
	title: string;
	description: string;
	children: React.ReactNode;
}) {
	return (
		<section className="grid gap-6 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[14rem_1fr]">
			<div>
				<h2 className="text-sm font-semibold">{title}</h2>
				<p className="mt-1 text-sm text-muted-foreground">{description}</p>
			</div>
			<div className="space-y-5">{children}</div>
		</section>
	);
}

function Setting({
	label,
	hint,
	children,
}: {
	label: string;
	hint?: string;
	children: React.ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-3">
			<div>
				<p className="text-sm">{label}</p>
				{hint && <p className="text-xs text-muted-foreground">{hint}</p>}
			</div>
			{children}
		</div>
	);
}

/** A tiny page mock in the scheme's colors. */
function SchemePreview({ swatches }: { swatches: readonly string[] }) {
	return (
		<span
			aria-hidden
			className="block h-16 w-full overflow-hidden rounded-md border"
			style={{ background: swatches[2] }}
		>
			<span className="flex h-full flex-col justify-center gap-1.5 px-3">
				<span className="h-1.5 w-1/2 rounded-full bg-white/80" />
				<span className="h-1.5 w-3/4 rounded-full bg-white/30" />
				<span
					className="mt-1 h-3 w-10 rounded"
					style={{ background: swatches[1] }}
				/>
			</span>
		</span>
	);
}

export default function SettingsPage() {
	const { theme, setTheme } = useThemePreference();
	const [scheme, setScheme] = useState<ColorScheme | null>(null);
	useEffect(() => setScheme(readColorScheme()), []);
	const sound = useRaceSound();
	const user = useAuthStore((s) => s.user);
	const mounted = useMounted();

	const queryClient = useQueryClient();
	const config = useQuery({
		queryKey: ["configuration"],
		queryFn: () => get<UserConfig>("/configuration/me"),
	});
	const save = useMutation({
		mutationFn: (update: Partial<UserConfig>) =>
			patch<Partial<UserConfig>, UserConfig>("/configuration/me", update),
		onSuccess: (updated) => {
			queryClient.setQueryData(["configuration"], updated);
			toast.success("Saved");
		},
		onError: (error) =>
			toast.error("Could not save", { description: error.message }),
	});

	return (
		<main className="container max-w-4xl py-10">
			<header className="mb-10">
				<h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
				<p className="mt-1 text-sm text-muted-foreground">
					Stored on your account, so they follow you to any device.
				</p>
			</header>

			<Section title="Account" description="How other racers find you.">
				<Setting
					label={user?.username ? `@${user.username}` : "Username"}
					hint={user?.email}
				>
					<Button variant="outline" size="sm" asChild>
						<Link href="/profile">Edit profile</Link>
					</Button>
				</Setting>
			</Section>

			<Section
				title="Appearance"
				description="Light or dark, and the accent color used everywhere."
			>
				<Setting label="Mode">
					{mounted ? (
						<Segmented
							label="Color mode"
							value={theme as ThemeMode}
							options={[
								{ value: "light" as ThemeMode, label: "Light" },
								{ value: "dark" as ThemeMode, label: "Dark" },
								{ value: "system" as ThemeMode, label: "System" },
							]}
							onChange={setTheme}
						/>
					) : (
						<Skeleton className="h-8 w-48" />
					)}
				</Setting>
				<div className="grid gap-3 sm:grid-cols-3">
					{COLOR_SCHEMES.map((option) => {
						const active = scheme === option.name;
						return (
							<button
								type="button"
								key={option.name}
								aria-pressed={active}
								onClick={() => {
									applyColorScheme(option.name);
									setScheme(option.name);
								}}
								className={cn(
									"space-y-2 rounded-xl border p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
									active
										? "border-primary ring-1 ring-primary"
										: "hover:border-foreground/25",
								)}
							>
								<SchemePreview swatches={option.swatches} />
								<span className="flex items-center justify-between px-1 text-sm">
									{option.label}
									{active && <Check className="h-4 w-4 text-primary" />}
								</span>
							</button>
						);
					})}
				</div>
			</Section>

			<Section
				title="Practice"
				description="The test that loads when you open Practice."
			>
				{!config.data ? (
					<Skeleton className="h-28 w-full" />
				) : (
					<>
						<Setting label="Default test">
							<Segmented
								label="Default test"
								value={config.data.mode}
								options={[
									{ value: "TIME" as const, label: "Timed" },
									{ value: "WORDS" as const, label: "Words" },
								]}
								onChange={(mode) => save.mutate({ mode })}
							/>
						</Setting>
						<Setting label="Timed length">
							<Segmented
								label="Timed length"
								value={config.data.time}
								options={subModesByMode.time.map((v) => ({
									value: v as number,
									label: `${v} seconds`,
								}))}
								onChange={(time) => save.mutate({ time })}
							/>
						</Setting>
						<Setting label="Word count">
							<Segmented
								label="Word count"
								value={config.data.words}
								options={subModesByMode.words.map((v) => ({
									value: v as number,
									label: `${v} words`,
								}))}
								onChange={(words) => save.mutate({ words })}
							/>
						</Setting>
					</>
				)}
			</Section>

			<Section title="Races" description="Saved in this browser.">
				<Setting label="Countdown sound" hint="A short beep on 3 · 2 · 1 · GO">
					<ChipSwitch
						label={sound.enabled ? "On" : "Off"}
						on={sound.enabled}
						icon={
							sound.enabled ? (
								<Volume2 className="h-3.5 w-3.5" />
							) : (
								<VolumeX className="h-3.5 w-3.5" />
							)
						}
						onToggle={sound.toggle}
					/>
				</Setting>
			</Section>
		</main>
	);
}
