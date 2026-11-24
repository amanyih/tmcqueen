"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, KeyRound, Loader2, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { clearApiToken, get, patch } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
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
