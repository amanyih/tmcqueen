"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { subModesByMode } from "@/features/practice/search-params";
import { Swatches } from "@/features/shared/components/theme-switcher";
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
import { get, patch } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type UserConfig = {
	theme: "LIGHT" | "DARK" | "SYSTEM";
	mode: "TIME" | "WORDS";
	time: number;
	words: number;
};

const item = "border border-border gap-2";

export default function SettingsPage() {
	const { theme, setTheme } = useThemePreference();
	const [scheme, setScheme] = useState<ColorScheme | null>(null);
	useEffect(() => setScheme(readColorScheme()), []);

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
		<main className="container mx-auto max-w-2xl space-y-6 px-4 py-8">
			<h1 className="text-3xl font-bold text-primary">Settings</h1>

			<Card>
				<CardHeader>
					<CardTitle>Appearance</CardTitle>
					<CardDescription>
						Theme follows you across devices when signed in.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					<div className="space-y-2">
						<Label>Mode</Label>
						<ToggleGroup
							type="single"
							value={theme}
							onValueChange={(value) => value && setTheme(value as ThemeMode)}
							className="justify-start"
						>
							<ToggleGroupItem value="light" className={item}>
								<Sun className="h-4 w-4" /> Light
							</ToggleGroupItem>
							<ToggleGroupItem value="dark" className={item}>
								<Moon className="h-4 w-4" /> Dark
							</ToggleGroupItem>
							<ToggleGroupItem value="system" className={item}>
								<Monitor className="h-4 w-4" /> System
							</ToggleGroupItem>
						</ToggleGroup>
					</div>
					<div className="space-y-2">
						<Label>Colors</Label>
						<div className="grid gap-2 sm:grid-cols-3">
							{COLOR_SCHEMES.map((option) => (
								<button
									type="button"
									key={option.name}
									aria-pressed={scheme === option.name}
									onClick={() => {
										applyColorScheme(option.name);
										setScheme(option.name);
									}}
									className={cn(
										"flex items-center justify-between gap-2 rounded-md border p-3 text-sm",
										scheme === option.name
											? "border-primary ring-1 ring-primary"
											: "border-border",
									)}
								>
									{option.label}
									<Swatches colors={option.swatches} />
								</button>
							))}
						</div>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Practice defaults</CardTitle>
					<CardDescription>
						The test that loads when you open Practice.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					{!config.data ? (
						<Skeleton className="h-24 w-full" />
					) : (
						<>
							<div className="space-y-2">
								<Label>Default mode</Label>
								<ToggleGroup
									type="single"
									value={config.data.mode}
									onValueChange={(value) =>
										value && save.mutate({ mode: value as UserConfig["mode"] })
									}
									className="justify-start"
								>
									<ToggleGroupItem value="TIME" className={item}>
										Time
									</ToggleGroupItem>
									<ToggleGroupItem value="WORDS" className={item}>
										Words
									</ToggleGroupItem>
								</ToggleGroup>
							</div>
							<div className="space-y-2">
								<Label>Time test length (seconds)</Label>
								<ToggleGroup
									type="single"
									value={String(config.data.time)}
									onValueChange={(value) =>
										value && save.mutate({ time: Number(value) })
									}
									className="justify-start"
								>
									{subModesByMode.time.map((value) => (
										<ToggleGroupItem
											key={value}
											value={String(value)}
											className={item}
											aria-label={`${value} seconds`}
										>
											{value}
										</ToggleGroupItem>
									))}
								</ToggleGroup>
							</div>
							<div className="space-y-2">
								<Label>Words test length</Label>
								<ToggleGroup
									type="single"
									value={String(config.data.words)}
									onValueChange={(value) =>
										value && save.mutate({ words: Number(value) })
									}
									className="justify-start"
								>
									{subModesByMode.words.map((value) => (
										<ToggleGroupItem
											key={value}
											value={String(value)}
											className={item}
											aria-label={`${value} words`}
										>
											{value}
										</ToggleGroupItem>
									))}
								</ToggleGroup>
							</div>
						</>
					)}
				</CardContent>
			</Card>
		</main>
	);
}
