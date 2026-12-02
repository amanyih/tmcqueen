"use client";

import { Download, Link2, Loader2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { post } from "@/lib/api-client";

type Target = "race" | "test" | "daily";
type Method = "link" | "image" | "native";

/** Counts a share (for /growth); never gets in the way. */
export function recordShare(target: Target, method: Method, raceId?: string) {
	void post("/growth/share", { target, method, raceId }).catch(() => {});
}

/**
 * Share a result: a preview of the card, then the OS share sheet (with the
 * image where the browser allows), copy link, or download the image.
 */
export function ShareDialog({
	open,
	onOpenChange,
	title,
	description,
	shareUrl: givenUrl,
	prepare,
	imageUrl: givenImage,
	text,
	target,
	raceId,
	fileName,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: string;
	/** The link people open; its preview shows the card. */
	shareUrl?: string;
	/**
	 * Makes the link when the dialog opens (e.g. saves the result first).
	 * Callers memoize it so reopening doesn't make another.
	 */
	prepare?: () => Promise<{ url: string; image: string }>;
	/** The card; with `prepare`, the one it returns. */
	imageUrl?: string;
	/** Message that goes with the link. */
	text: string;
	target: Target;
	raceId?: string;
	fileName: string;
}) {
	const [busy, setBusy] = useState<Method | null>(null);
	const [prepared, setPrepared] = useState<{
		url: string;
		image: string;
	} | null>(null);
	const preparedUrl = prepared?.url ?? null;
	const imageUrl = givenImage ?? prepared?.image ?? null;
	const [prepareFailed, setPrepareFailed] = useState(false);
	const shareUrl = givenUrl ?? preparedUrl;
	useEffect(() => {
		if (!open || givenUrl || preparedUrl || !prepare) return;
		let active = true;
		setPrepareFailed(false);
		prepare().then(
			(made) => active && setPrepared(made),
			() => active && setPrepareFailed(true),
		);
		return () => {
			active = false;
		};
	}, [open, givenUrl, preparedUrl, prepare]);
	const linkReady = !!shareUrl;
	const canNativeShare =
		typeof navigator !== "undefined" && typeof navigator.share === "function";

	const imageFile = async () => {
		if (!imageUrl) throw new Error("No card yet");
		const res = await fetch(imageUrl);
		const blob = await res.blob();
		return new File([blob], fileName, { type: blob.type || "image/png" });
	};

	const copyLink = async () => {
		setBusy("link");
		try {
			await navigator.clipboard.writeText(`${text} ${shareUrl}`);
			recordShare(target, "link", raceId);
			toast.success("Link copied", {
				description: "Paste it anywhere; the preview shows your card.",
			});
		} catch {
			toast.error("Couldn't copy the link");
		} finally {
			setBusy(null);
		}
	};

	const download = async () => {
		setBusy("image");
		try {
			const file = await imageFile();
			const url = URL.createObjectURL(file);
			const a = document.createElement("a");
			a.href = url;
			a.download = fileName;
			a.click();
			URL.revokeObjectURL(url);
			recordShare(target, "image", raceId);
		} catch {
			toast.error("Couldn't download the image");
		} finally {
			setBusy(null);
		}
	};

	const nativeShare = async () => {
		setBusy("native");
		try {
			const file = await imageFile().catch(() => null);
			const data: ShareData = { title, text, url: shareUrl ?? undefined };
			if (file && navigator.canShare?.({ files: [file] })) data.files = [file];
			await navigator.share(data);
			recordShare(target, "native", raceId);
		} catch (error) {
			if ((error as Error)?.name !== "AbortError")
				toast.error("Couldn't open sharing");
		} finally {
			setBusy(null);
		}
	};

	const icon = (m: Method, Icon: typeof Share2) =>
		busy === m ? (
			<Loader2 className="mr-2 h-4 w-4 animate-spin" />
		) : (
			<Icon className="mr-2 h-4 w-4" />
		);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-xl">
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				<div className="overflow-hidden rounded-xl border bg-muted">
					{imageUrl ? (
						// biome-ignore lint/performance/noImgElement: generated card image
						<img
							src={imageUrl}
							alt="Your share card"
							width={1200}
							height={630}
							className="aspect-[1200/630] h-auto w-full"
						/>
					) : (
						<div className="aspect-[1200/630] w-full animate-pulse" />
					)}
				</div>
				<div className="flex flex-wrap gap-2">
					{canNativeShare && (
						<Button onClick={nativeShare} disabled={!!busy || !linkReady}>
							{icon("native", Share2)} Share
						</Button>
					)}
					<Button
						variant={canNativeShare ? "outline" : "default"}
						onClick={copyLink}
						disabled={!!busy || !linkReady}
					>
						{icon("link", Link2)} Copy link
					</Button>
					<Button
						variant="outline"
						onClick={download}
						disabled={!!busy || !imageUrl}
					>
						{icon("image", Download)} Download image
					</Button>
				</div>
				<p
					className="flex min-h-5 items-center gap-2 truncate font-mono text-xs text-muted-foreground"
					data-testid="share-link"
				>
					{shareUrl ? (
						shareUrl.replace(/^https?:\/\//, "")
					) : prepareFailed ? (
						<span className="font-sans text-destructive">
							Couldn&apos;t make a link. Check your connection and try again.
						</span>
					) : (
						<>
							<Loader2 className="h-3.5 w-3.5 animate-spin" /> Making your link…
						</>
					)}
				</p>
			</DialogContent>
		</Dialog>
	);
}
