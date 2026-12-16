"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	Check,
	Compass,
	MessageSquareWarning,
	Volume2,
	VolumeX,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useRestartTour } from "@/features/account/walkthrough";
import { ExtensionSettings } from "@/features/extension/extension-settings";
import { useFeedback } from "@/features/feedback/feedback-dialog";
import { TypingArea } from "@/features/practice/components/typing-area";
import {
	createEngine,
	typeChar as engineType,
} from "@/features/practice/engine/typing-engine";
import {
	formatLength,
	isValidSubMode,
	subModesByMode,
} from "@/features/practice/search-params";
import { useRaceSound } from "@/features/race/lib/sound";
import {
	DeleteAccountSetting,
	ExportSetting,
	GhostSetting,
	NotificationSettings,
	PasswordSetting,
	TwoFactorSetting,
} from "@/features/settings/components/account-settings";
import { ChipSwitch, Segmented } from "@/features/shared/components/choice";
import { LAYOUTS, type LayoutId } from "@/features/shared/keyboard/layouts";
import {
	type CaretStyle,
	type TextSize,
	type TypingFont,
	usePreferences,
} from "@/features/shared/store/preferences";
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
	tour,
	id,
	children,
}: {
	title: string;
	description: string;
	/** Anchor for links into the page (e.g. from emails). */
	id?: string;
	/** Walkthrough anchor (see walkthrough.tsx). */
	tour?: string;
	children: React.ReactNode;
}) {
	return (
		<section
			id={id}
			aria-label={title}
			data-tour={tour}
			className="grid gap-6 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[14rem_1fr]"
		>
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

function Toggle({
	label,
	hint,
	checked,
	onChange,
}: {
	label: string;
	hint?: string;
	checked: boolean;
	onChange: (value: boolean) => void;
}) {
	return (
		<Setting label={label} hint={hint}>
			<Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
		</Setting>
	);
}

/** A sample line in the current typing preferences, mid-test. */
function TypingPreview() {
	let state = createEngine([
		"the",
		"quick",
		"brown",
		"fox",
		"jumps",
		"over",
		"the",
		"lazy",
		"dog",
		"and",
		"keeps",
		"on",
		"racing",
	]);
	for (const [i, ch] of Array.from("the quixk br").entries())
		state = engineType(state, ch, i);
	return (
		<div className="rounded-xl border bg-card px-5 py-4" aria-hidden>
			<TypingArea
				words={state.words}
				currentWordIndex={state.wordIndex}
				currentLetterIndex={state.letterIndex}
				lines={2}
			/>
		</div>
	);
}

/** Preset lengths plus a number box for anything else. */
function LengthSetting({
	label,
	mode,
	value,
	onChange,
}: {
	label: string;
	mode: "time" | "words";
	value: number;
	onChange: (value: number) => void;
}) {
	const [custom, setCustom] = useState("");
	const presets = subModesByMode[mode];
	useEffect(
		() => setCustom(presets.includes(value) ? "" : String(value)),
		[presets, value],
	);
	const commit = () => {
		const n = Number(custom);
		if (!custom || n === value) return;
		if (!isValidSubMode(mode, n)) {
			toast.error(mode === "time" ? "5–3600 seconds" : "5–1000 words");
			setCustom(presets.includes(value) ? "" : String(value));
			return;
		}
		onChange(n);
	};
	return (
		<Setting label={label} hint={formatLength(mode, value)}>
			<div className="flex flex-wrap items-center justify-end gap-2">
				<Segmented
					label={label}
					value={value}
					options={presets.map((v) => ({
						value: v as number,
						label: formatLength(mode, v),
					}))}
					onChange={onChange}
				/>
				<Input
					type="number"
					aria-label={`Custom ${label.toLowerCase()}`}
					placeholder={mode === "time" ? "secs" : "words"}
					className="h-8 w-20"
					value={custom}
					onChange={(e) => setCustom(e.target.value)}
					onBlur={commit}
					onKeyDown={(e) => {
						if (e.key === "Enter") e.currentTarget.blur();
					}}
				/>
			</div>
		</Setting>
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
	const prefs = usePreferences();
	const user = useAuthStore((s) => s.user);
	const mounted = useMounted();
	const restartTour = useRestartTour();
	const showFeedback = useFeedback((s) => s.show);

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
				{user?.email && <PasswordSetting email={user.email} />}
				{user?.email && (
					<div data-tour="security">
						<TwoFactorSetting />
					</div>
				)}
			</Section>

			{user && (
				<Section
					id="notifications"
					title="Notifications"
					description="Turned-off kinds don't show up in your notifications."
				>
					<NotificationSettings />
				</Section>
			)}

			{user && (
				<Section
					id="extension"
					title="Browser extension"
					description="Practise on any page. Its results feed Smart practice, never bests or boards."
				>
					<ExtensionSettings />
				</Section>
			)}

			<Section
				tour="appearance"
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
				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
				title="Typing"
				description="How the text and caret look and behave. Saved in this browser."
			>
				<TypingPreview />
				<Setting label="Font">
					<Segmented
						label="Typing font"
						value={prefs.typingFont}
						options={[
							{ value: "sans" as TypingFont, label: "Sans" },
							{ value: "mono" as TypingFont, label: "Mono" },
							{ value: "serif" as TypingFont, label: "Serif" },
						]}
						onChange={(typingFont) => prefs.set({ typingFont })}
					/>
				</Setting>
				<Setting label="Text size">
					<Segmented
						label="Text size"
						value={prefs.textSize}
						options={[
							{ value: "sm" as TextSize, label: "S" },
							{ value: "md" as TextSize, label: "M" },
							{ value: "lg" as TextSize, label: "L" },
							{ value: "xl" as TextSize, label: "XL" },
						]}
						onChange={(textSize) => prefs.set({ textSize })}
					/>
				</Setting>
				<Setting label="Caret">
					<Segmented
						label="Caret style"
						value={prefs.caret}
						options={[
							{ value: "line" as CaretStyle, label: "Line" },
							{ value: "block" as CaretStyle, label: "Block" },
							{ value: "underline" as CaretStyle, label: "Underline" },
						]}
						onChange={(caret) => prefs.set({ caret })}
					/>
				</Setting>
				<Setting label="Visible lines">
					<Segmented
						label="Visible lines"
						value={prefs.lines}
						options={[2, 3, 4].map((n) => ({
							value: n as 2 | 3 | 4,
							label: String(n),
						}))}
						onChange={(lines) => prefs.set({ lines })}
					/>
				</Setting>
				<Toggle
					label="Blinking caret"
					checked={prefs.caretBlink}
					onChange={(caretBlink) => prefs.set({ caretBlink })}
				/>
				<Toggle
					label="Highlight the current word"
					checked={prefs.highlightWord}
					onChange={(highlightWord) => prefs.set({ highlightWord })}
				/>
				<Toggle
					label="Underline focus letters"
					hint="In adaptive practice, mark the letters each round is working on"
					checked={prefs.targetHighlight}
					onChange={(targetHighlight) => prefs.set({ targetHighlight })}
				/>
				<Toggle
					label="Live speed and accuracy"
					hint="Show wpm and accuracy while you type"
					checked={prefs.liveStats}
					onChange={(liveStats) => prefs.set({ liveStats })}
				/>
				<Toggle
					label="Stop on errors"
					hint="Practice only: the caret waits for the right key"
					checked={prefs.stopOnError}
					onChange={(stopOnError) => prefs.set({ stopOnError })}
				/>
				<Toggle
					label="Focus mode"
					hint="Hide everything but the text while a test runs"
					checked={prefs.focusMode}
					onChange={(focusMode) => prefs.set({ focusMode })}
				/>
				<Toggle
					label="Key sounds"
					hint="A soft tick per key, lower for mistakes"
					checked={prefs.keySound}
					onChange={(keySound) => prefs.set({ keySound })}
				/>
				<div className="flex justify-end">
					<Button variant="ghost" size="sm" onClick={prefs.reset}>
						Reset typing settings
					</Button>
				</div>
			</Section>

			<Section
				title="Keyboard"
				description="The on-screen keyboard under the practice text. Ctrl/⌘ K also shows or hides it."
			>
				<Toggle
					label="Keyboard guide"
					hint="Show the next key and the keys of the same finger"
					checked={prefs.keyboardGuide}
					onChange={(keyboardGuide) => prefs.set({ keyboardGuide })}
				/>
				<Toggle
					label="Hands"
					hint="Show which finger presses the next key"
					checked={prefs.keyboardHands}
					onChange={(keyboardHands) => prefs.set({ keyboardHands })}
				/>
				<Setting
					label="Layout"
					hint="Automatic uses the language's usual layout"
				>
					<Segmented
						label="Keyboard layout"
						value={prefs.keyboardLayout}
						options={[
							{ value: "auto" as const, label: "Automatic" },
							...(Object.keys(LAYOUTS) as LayoutId[]).map((id) => ({
								value: id,
								label: LAYOUTS[id].name,
							})),
						]}
						onChange={(keyboardLayout) => prefs.set({ keyboardLayout })}
					/>
				</Setting>
			</Section>

			<Section
				title="Practice"
				description="The test that loads when you open Practice. Pick a preset or type any length."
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
						<LengthSetting
							label="Timed length"
							mode="time"
							value={config.data.time}
							onChange={(time) => save.mutate({ time })}
						/>
						<LengthSetting
							label="Word count"
							mode="words"
							value={config.data.words}
							onChange={(words) => save.mutate({ words })}
						/>
					</>
				)}
			</Section>

			<Section title="Races & motion" description="Saved in this browser.">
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
				<Toggle
					label="Reduce motion"
					hint="Calm animations, confetti and speed lines"
					checked={prefs.reduceMotion}
					onChange={(reduceMotion) => prefs.set({ reduceMotion })}
				/>
			</Section>

			{user && (
				<Section
					title="Privacy & data"
					description="What others see of you, and your data."
				>
					<GhostSetting />
					<ExportSetting />
					<DeleteAccountSetting />
					<p className="text-xs text-muted-foreground">
						Read the{" "}
						<Link href="/privacy" className="underline underline-offset-2">
							privacy policy
						</Link>{" "}
						and{" "}
						<Link href="/terms" className="underline underline-offset-2">
							terms
						</Link>
						.
					</p>
				</Section>
			)}
			<Section
				title="Help"
				description="Find your way around, or tell us what to fix."
			>
				{user && (
					<Setting
						label="Take the tour"
						hint="A short walk through practice, the daily challenge, races, your profile and settings."
					>
						<Button variant="outline" size="sm" onClick={restartTour}>
							<Compass className="mr-2 h-4 w-4" /> Start tour
						</Button>
					</Setting>
				)}
				<Setting
					label="Report a bug or share an idea"
					hint="Goes straight to the people building Keys."
				>
					<Button variant="outline" size="sm" onClick={() => showFeedback()}>
						<MessageSquareWarning className="mr-2 h-4 w-4" /> Send feedback
					</Button>
				</Setting>
			</Section>
		</main>
	);
}
