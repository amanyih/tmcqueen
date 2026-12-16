"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { del, get } from "@/lib/api-client";

type Summary = { browsers: number; lastUsedAt: string | null; results: number };
const key = ["extension", "links"];

/** Settings: browsers linked to the extension, and unlinking them. */
export function ExtensionSettings() {
	const queryClient = useQueryClient();
	const summary = useQuery({
		queryKey: key,
		queryFn: () => get<Summary>("/extension/links"),
	});
	const unlink = useMutation({
		mutationFn: () => del<{ unlinked: number }>("/extension/links"),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: key });
			toast.success("Every browser is unlinked");
		},
		onError: (error) =>
			toast.error("Could not unlink", {
				description: error instanceof Error ? error.message : undefined,
			}),
	});
	const s = summary.data;
	return (
		<div className="flex flex-wrap items-center justify-between gap-3">
			<div>
				<p className="text-sm font-medium" data-testid="extension-summary">
					{!s
						? "…"
						: s.browsers
							? `${s.browsers} ${s.browsers === 1 ? "browser" : "browsers"} linked`
							: "No browsers linked"}
				</p>
				<p className="text-sm text-muted-foreground">
					{s?.results
						? `${s.results} ${s.results === 1 ? "test" : "tests"} from the extension tune Smart practice.`
						: "Type in the extension and it tunes Smart practice here."}
				</p>
			</div>
			<div className="flex gap-2">
				<Button variant="outline" size="sm" asChild>
					<Link href="/extension/link">Link a browser</Link>
				</Button>
				{!!s?.browsers && (
					<Button
						variant="outline"
						size="sm"
						disabled={unlink.isPending}
						onClick={() => unlink.mutate()}
					>
						Unlink all
					</Button>
				)}
			</div>
		</div>
	);
}
