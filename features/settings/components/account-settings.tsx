"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, KeyRound, Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { Switch } from "@/components/ui/switch";
import { clearApiToken, get, patch } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";

/** Notification groups (as Hudson's notification-groups.ts). */
export const NOTIFICATION_GROUPS = [
	{
		id: "invites",
		label: "Race invites and rematches",
		hint: "When someone invites you to a race.",
	},
	{
		id: "race_results",
		label: "Race results",
		hint: "Wins, podiums and finishes after a race ends.",
	},
	{
		id: "friends",
		label: "Friends",
		hint: "Friend requests and accepted requests.",
	},
	{
		id: "progress",
		label: "Badges and levels",
		hint: "New badges and reaching a new level.",
	},
	{
		id: "reminders",
		label: "Reminders",
		hint: "Evenings your daily streak would end (also by email, to a confirmed address), and Grand Prix lobbies you asked about.",
	},
] as const;

type Preferences = { mutedNotifications: string[]; allowGhost: boolean };

function Row({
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

/** Server-kept preferences from /user/me, with an optimistic save. */
function usePreferencesOnServer() {
	const queryClient = useQueryClient();
	const me = useQuery({
		queryKey: ["me"],
		queryFn: () => get<Preferences & Record<string, unknown>>("/user/me"),
	});
	const save = useMutation({
		mutationFn: (update: Partial<Preferences>) =>
			patch<Partial<Preferences>, Preferences>("/user/me/preferences", update),
		onMutate: (update) => {
			queryClient.setQueryData(["me"], (old: object | undefined) =>
				old ? { ...old, ...update } : old,
			);
		},
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: ["notifications"] });
		},
		onError: (error) => {
			void queryClient.invalidateQueries({ queryKey: ["me"] });
			toast.error("Could not save", { description: error.message });
		},
	});
	return { prefs: me.data, save: save.mutate };
}

export function NotificationSettings() {
	const { prefs, save } = usePreferencesOnServer();
	if (!prefs) return null;
	const muted = new Set(prefs.mutedNotifications ?? []);
	return (
		<>
			{NOTIFICATION_GROUPS.map((group) => (
				<Row key={group.id} label={group.label} hint={group.hint}>
					<Switch
						aria-label={group.label}
						checked={!muted.has(group.id)}
						onCheckedChange={(on) => {
							const next = new Set(muted);
							if (on) next.delete(group.id);
							else next.add(group.id);
							save({ mutedNotifications: [...next] });
						}}
					/>
				</Row>
			))}
		</>
	);
}

export function GhostSetting() {
	const { prefs, save } = usePreferencesOnServer();
	if (!prefs) return null;
	return (
		<Row
			label="Race as a ghost"
			hint="Quick races may replay your runs as a labelled ghost."
		>
			<Switch
				aria-label="Race as a ghost"
				checked={prefs.allowGhost ?? true}
				onCheckedChange={(allowGhost) => save({ allowGhost })}
			/>
		</Row>
	);
}

/** Does this account sign in with a password (not only Google/GitHub)? */
function useHasPassword() {
	return useQuery({
		queryKey: ["auth-accounts"],
		queryFn: async () => {
			const { data } = await authClient.listAccounts();
			return (data ?? []).some(
				(a: { providerId: string }) => a.providerId === "credential",
			);
		},
	});
}

export function PasswordSetting({ email }: { email: string }) {
	const hasPassword = useHasPassword();
	const [open, setOpen] = useState(false);
	const [current, setCurrent] = useState("");
	const [next, setNext] = useState("");
	const [busy, setBusy] = useState(false);

	if (hasPassword.data === false) {
		// Signed up with Google/GitHub: a password is set through the email link.
		return (
			<Row
				label="Password"
				hint="You sign in with a linked account. Add a password by email."
			>
				<Button
					variant="outline"
					size="sm"
					onClick={async () => {
						const { error } = await authClient.requestPasswordReset({
							email,
							redirectTo: "/reset-password",
						});
						if (error) toast.error("Could not send the link");
						else toast.success("Check your email for a link to set it");
					}}
				>
					<KeyRound className="mr-2 h-4 w-4" /> Set a password
				</Button>
			</Row>
		);
	}

	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (next.length < 8) {
			toast.error("Use at least 8 characters");
			return;
		}
		setBusy(true);
		const { error } = await authClient.changePassword({
			currentPassword: current,
			newPassword: next,
			revokeOtherSessions: true,
		});
		setBusy(false);
		if (error) {
			toast.error("Password not changed", { description: error.message });
			return;
		}
		toast.success("Password changed", {
			description: "Other devices were signed out.",
		});
		setOpen(false);
		setCurrent("");
		setNext("");
	};

	return (
		<div className="space-y-3">
			<Row label="Password" hint="Changing it signs out your other devices.">
				<Button
					variant="outline"
					size="sm"
					onClick={() => setOpen((o) => !o)}
					aria-expanded={open}
				>
					<KeyRound className="mr-2 h-4 w-4" /> Change password
				</Button>
			</Row>
			{open && (
				<form
					onSubmit={submit}
					className="grid gap-2 rounded-xl border p-3 sm:grid-cols-[1fr_1fr_auto]"
				>
					<Input
						type="password"
						autoComplete="current-password"
						placeholder="Current password"
						aria-label="Current password"
						value={current}
						onChange={(e) => setCurrent(e.target.value)}
						required
					/>
					<Input
						type="password"
						autoComplete="new-password"
						placeholder="New password (8+ characters)"
						aria-label="New password"
						value={next}
						onChange={(e) => setNext(e.target.value)}
						required
						minLength={8}
					/>
					<Button type="submit" size="sm" disabled={busy}>
						{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						Save
					</Button>
				</form>
			)}
		</div>
	);
}

export function ExportSetting() {
	const [busy, setBusy] = useState(false);
	const download = async () => {
		setBusy(true);
		try {
			const [{ data: session }, { data: accounts }, keys] = await Promise.all([
				authClient.getSession(),
				authClient.listAccounts(),
				get<Record<string, unknown>>("/user/me/export"),
			]);
			const file = {
				account: session && {
					email: session.user.email,
					name: session.user.name,
					emailVerified: session.user.emailVerified,
					createdAt: session.user.createdAt,
					signInMethods: (accounts ?? []).map(
						(a: { providerId: string }) => a.providerId,
					),
				},
				...keys,
			};
			const url = URL.createObjectURL(
				new Blob([JSON.stringify(file, null, 2)], {
					type: "application/json",
				}),
			);
			const link = document.createElement("a");
			link.href = url;
			link.download = `keys-data-${new Date().toISOString().slice(0, 10)}.json`;
			link.click();
			URL.revokeObjectURL(url);
		} catch (error) {
			toast.error("Could not export your data", {
				description: error instanceof Error ? error.message : undefined,
			});
		} finally {
			setBusy(false);
		}
	};
	return (
		<Row
			label="Your data"
			hint="Every result, race, stat and setting we keep, as a JSON file."
		>
			<Button variant="outline" size="sm" onClick={download} disabled={busy}>
				{busy ? (
					<Loader2 className="mr-2 h-4 w-4 animate-spin" />
				) : (
					<Download className="mr-2 h-4 w-4" />
				)}
				Download my data
			</Button>
		</Row>
	);
}

export function DeleteAccountSetting() {
	const router = useRouter();
	const logout = useAuthStore((s) => s.logout);
	const hasPassword = useHasPassword();
	const [password, setPassword] = useState("");
	const [confirm, setConfirm] = useState("");
	const [busy, setBusy] = useState(false);

	const remove = async () => {
		setBusy(true);
		const { error } = await authClient.deleteUser(
			hasPassword.data ? { password } : {},
		);
		setBusy(false);
		if (error) {
			toast.error("Account not deleted", {
				description:
					error.status === 400 && !hasPassword.data
						? "For your safety, sign out and back in, then try again."
						: error.message,
			});
			return;
		}
		clearApiToken();
		logout();
		toast.success("Your account and data were deleted");
		router.push("/");
		router.refresh();
	};

	return (
		<Row
			label="Delete account"
			hint="Removes your account, results, races, stats and badges for good."
		>
			<AlertDialog>
				<AlertDialogTrigger asChild>
					<Button
						variant="outline"
						size="sm"
						className="text-destructive hover:text-destructive"
					>
						<Trash2 className="mr-2 h-4 w-4" /> Delete account
					</Button>
				</AlertDialogTrigger>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete your account?</AlertDialogTitle>
						<AlertDialogDescription>
							This can&apos;t be undone. Your results, stats, badges, friends
							and chat messages are deleted. Races you raced with others stay
							for them, without you.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<div className="space-y-2">
						{hasPassword.data && (
							<Input
								type="password"
								autoComplete="current-password"
								placeholder="Your password"
								aria-label="Your password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
						)}
						<Input
							placeholder='Type "delete" to confirm'
							aria-label='Type "delete" to confirm'
							value={confirm}
							onChange={(e) => setConfirm(e.target.value)}
						/>
					</div>
					<AlertDialogFooter>
						<AlertDialogCancel>Keep my account</AlertDialogCancel>
						<Button
							variant="destructive"
							disabled={
								busy ||
								confirm.trim().toLowerCase() !== "delete" ||
								(hasPassword.data === true && !password)
							}
							onClick={remove}
						>
							{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
							Delete forever
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</Row>
	);
}

type TwoFactorStepName = "password" | "scan" | "codes";

/** The secret inside an otpauth:// URI, grouped for typing by hand. */
function secretOf(totpURI: string) {
	const secret = new URL(totpURI).searchParams.get("secret") ?? "";
	return secret.match(/.{1,4}/g)?.join(" ") ?? secret;
}

function BackupCodes({ codes }: { codes: string[] }) {
	const text = codes.join("\n");
	return (
		<div className="space-y-3">
			<ul className="grid grid-cols-2 gap-1.5 rounded-xl border bg-surface p-3 font-mono text-sm">
				{codes.map((c) => (
					<li key={c}>{c}</li>
				))}
			</ul>
			<div className="flex gap-2">
				<Button
					variant="outline"
					size="sm"
					onClick={() =>
						navigator.clipboard
							.writeText(text)
							.then(() => toast.success("Backup codes copied"))
					}
				>
					Copy
				</Button>
				<Button
					variant="outline"
					size="sm"
					onClick={() => {
						const url = URL.createObjectURL(
							new Blob([`Keys backup codes\n\n${text}\n`], {
								type: "text/plain",
							}),
						);
						const a = document.createElement("a");
						a.href = url;
						a.download = "keys-backup-codes.txt";
						a.click();
						URL.revokeObjectURL(url);
					}}
				>
					<Download className="mr-2 h-3.5 w-3.5" /> Download
				</Button>
			</div>
			<p className="text-xs text-muted-foreground">
				Each code signs you in once if you lose your phone. Keep them somewhere
				safe; they won&apos;t be shown again.
			</p>
		</div>
	);
}

/** Turn on two-factor: password → scan the QR code → first code → backup codes. */
function EnableTwoFactor({
	onEnabled,
	onOpenChange,
}: {
	onEnabled: () => void;
	/** The setting stays in "setting up" mode while this is open. */
	onOpenChange: (open: boolean) => void;
}) {
	const [open, setOpenState] = useState(false);
	const setOpen = (next: boolean) => {
		setOpenState(next);
		onOpenChange(next);
	};
	const [step, setStep] = useState<TwoFactorStepName>("password");
	const [password, setPassword] = useState("");
	const [code, setCode] = useState("");
	const [busy, setBusy] = useState(false);
	const [setup, setSetup] = useState<{
		uri: string;
		qr: string;
		backupCodes: string[];
	} | null>(null);

	const reset = () => {
		setStep("password");
		setPassword("");
		setCode("");
		setSetup(null);
	};

	const start = async (e: React.FormEvent) => {
		e.preventDefault();
		setBusy(true);
		const { data, error } = await authClient.twoFactor.enable({ password });
		if (error || !data) {
			setBusy(false);
			toast.error("Couldn't start", {
				description: error?.message ?? "Check your password.",
			});
			return;
		}
		// This site sets up an authenticator app (TOTP), never email codes.
		if (data.method !== "totp") {
			setBusy(false);
			toast.error("Couldn't start", {
				description: "Authenticator apps aren't available right now.",
			});
			return;
		}
		const QRCode = await import("qrcode");
		const qr = await QRCode.toDataURL(data.totpURI, { margin: 1, width: 220 });
		setSetup({ uri: data.totpURI, qr, backupCodes: data.backupCodes });
		setBusy(false);
		setStep("scan");
	};

	const confirm = async (e: React.FormEvent) => {
		e.preventDefault();
		setBusy(true);
		const { error } = await authClient.twoFactor.verifyTotp({
			code: code.replace(/\s/g, ""),
		});
		setBusy(false);
		if (error) {
			toast.error("That code didn't work", {
				description: "Use the newest code your app shows for Keys.",
			});
			return;
		}
		// Show the backup codes first: telling the page now would swap this
		// setting to its "On" state and close the dialog before they're seen.
		setStep("codes");
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					if (step === "codes") onEnabled();
					reset();
				}
			}}
		>
			<DialogTrigger asChild>
				<Button variant="outline" size="sm">
					<ShieldCheck className="mr-2 h-4 w-4" /> Turn on
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Two-factor authentication</DialogTitle>
					<DialogDescription>
						{step === "password"
							? "Signing in will also need a code from an authenticator app (Google Authenticator, 1Password, Authy…). Confirm your password to start."
							: step === "scan"
								? "Scan this with your authenticator app, then enter the 6-digit code it shows."
								: "Two-factor is on. Save these backup codes now."}
					</DialogDescription>
				</DialogHeader>

				{step === "password" && (
					<form onSubmit={start} className="space-y-3">
						<Input
							type="password"
							autoComplete="current-password"
							placeholder="Your password"
							aria-label="Your password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							required
						/>
						<DialogFooter>
							<Button type="submit" disabled={busy || !password}>
								{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
								Continue
							</Button>
						</DialogFooter>
					</form>
				)}

				{step === "scan" && setup && (
					<form onSubmit={confirm} className="space-y-4">
						<div className="flex flex-col items-center gap-3">
							{/* biome-ignore lint/performance/noImgElement: a data URI, nothing to optimize */}
							<img
								src={setup.qr}
								width={220}
								height={220}
								alt="QR code for your authenticator app"
								className="rounded-lg border bg-white p-2"
							/>
							<p className="text-center text-xs text-muted-foreground">
								Can&apos;t scan? Enter this key in the app:
								<span className="mt-1 block select-all font-mono text-sm text-foreground">
									{secretOf(setup.uri)}
								</span>
							</p>
						</div>
						<Input
							autoFocus
							inputMode="numeric"
							autoComplete="one-time-code"
							placeholder="123 456"
							aria-label="Code from your authenticator app"
							maxLength={7}
							value={code}
							onChange={(e) => setCode(e.target.value)}
							className="text-center font-mono text-lg tracking-[0.3em]"
							required
						/>
						<DialogFooter>
							<Button
								type="submit"
								disabled={busy || code.replace(/\s/g, "").length < 6}
							>
								{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
								Turn on
							</Button>
						</DialogFooter>
					</form>
				)}

				{step === "codes" && setup && (
					<div className="space-y-4">
						<BackupCodes codes={setup.backupCodes} />
						<DialogFooter>
							<Button
								onClick={() => {
									setOpen(false);
									reset();
									onEnabled();
								}}
							>
								Done
							</Button>
						</DialogFooter>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

/** Password-confirmed actions on an account that has two-factor on. */
function TwoFactorAction({
	label,
	title,
	description,
	destructive,
	run,
}: {
	label: string;
	title: string;
	description: string;
	destructive?: boolean;
	run: (password: string) => Promise<string[] | undefined | false>;
}) {
	const [open, setOpen] = useState(false);
	const [password, setPassword] = useState("");
	const [busy, setBusy] = useState(false);
	const [codes, setCodes] = useState<string[] | null>(null);
	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					setPassword("");
					setCodes(null);
				}
			}}
		>
			<DialogTrigger asChild>
				<Button
					variant="outline"
					size="sm"
					className={cn(
						destructive && "text-destructive hover:text-destructive",
					)}
				>
					{label}
				</Button>
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				{codes ? (
					<div className="space-y-4">
						<BackupCodes codes={codes} />
						<DialogFooter>
							<Button onClick={() => setOpen(false)}>Done</Button>
						</DialogFooter>
					</div>
				) : (
					<form
						className="space-y-3"
						onSubmit={async (e) => {
							e.preventDefault();
							setBusy(true);
							const result = await run(password);
							setBusy(false);
							if (result === false) return;
							if (result) setCodes(result);
							else setOpen(false);
						}}
					>
						<Input
							type="password"
							autoComplete="current-password"
							placeholder="Your password"
							aria-label="Your password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							required
						/>
						<DialogFooter>
							<Button
								type="submit"
								variant={destructive ? "destructive" : "default"}
								disabled={busy || !password}
							>
								{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
								{label}
							</Button>
						</DialogFooter>
					</form>
				)}
			</DialogContent>
		</Dialog>
	);
}

export function TwoFactorSetting() {
	const { data: session, refetch: refetchSession } = authClient.useSession();
	const queryClient = useQueryClient();
	// A fresh token carries the new two-factor state to the API (and the
	// Locked In badge with it).
	const refetch = () => {
		refetchSession();
		clearApiToken();
		void queryClient.invalidateQueries({ queryKey: ["me"] });
		void queryClient.invalidateQueries({ queryKey: ["notifications"] });
	};
	const hasPassword = useHasPassword();
	const enabled = Boolean(
		(session?.user as { twoFactorEnabled?: boolean | null } | undefined)
			?.twoFactorEnabled,
	);
	// Verifying the first code refreshes the session (enabled = true) while
	// the backup codes are still on screen; keep the setup dialog until done.
	const [enrolling, setEnrolling] = useState(false);

	if (hasPassword.data === false) {
		return (
			<Row
				label="Two-factor authentication"
				hint="Set a password first (above); two-factor protects password sign-in."
			>
				<span className="text-xs text-muted-foreground">Unavailable</span>
			</Row>
		);
	}

	return (
		<Row
			label="Two-factor authentication"
			hint={
				enabled
					? "On. Signing in with your password also asks for a code from your authenticator app."
					: "Ask for a code from an authenticator app when signing in with your password."
			}
		>
			{enabled && !enrolling ? (
				<div className="flex flex-wrap gap-2">
					<span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
						<ShieldCheck className="h-3.5 w-3.5" /> On
					</span>
					<TwoFactorAction
						label="New backup codes"
						title="New backup codes"
						description="Your old backup codes stop working. Confirm your password."
						run={async (password) => {
							const { data, error } =
								await authClient.twoFactor.generateBackupCodes({ password });
							if (error || !data) {
								toast.error("Couldn't make new codes", {
									description: error?.message,
								});
								return false;
							}
							return data.backupCodes;
						}}
					/>
					<TwoFactorAction
						label="Turn off"
						title="Turn off two-factor?"
						description="Signing in will only need your password. Confirm it to turn two-factor off."
						destructive
						run={async (password) => {
							const { error } = await authClient.twoFactor.disable({
								password,
							});
							if (error) {
								toast.error("Two-factor is still on", {
									description: error.message,
								});
								return false;
							}
							toast.success("Two-factor is off");
							refetch();
							return undefined;
						}}
					/>
				</div>
			) : (
				<EnableTwoFactor
					onEnabled={() => refetch()}
					onOpenChange={setEnrolling}
				/>
			)}
		</Row>
	);
}
