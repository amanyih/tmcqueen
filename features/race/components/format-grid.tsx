"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { RACE_TEMPLATES, WIN_RULES } from "../rules";

/**
 * Every race template as a card: what it is, how it's won, how long. A
 * click opens a lobby with it (still changeable inside the lobby).
 */
export function FormatGrid({
	create,
	creating,
}: {
	create: (template?: string) => void;
	creating: string | null;
}) {
	return (
		<section aria-label="Race formats" className="space-y-2">
			<div className="flex items-baseline justify-between gap-3">
				<h2 className="text-sm font-semibold">Open a lobby by format</h2>
				<p className="text-xs text-subtle">
					Tune rules, length and language inside the lobby.
				</p>
			</div>
			<ul className="grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
				{RACE_TEMPLATES.map((t) => {
					const rule = WIN_RULES[t.winRule];
					const Icon = rule.icon;
					const busy = creating === t.id;
					return (
						<li key={t.id}>
							<button
								type="button"
								disabled={!!creating}
								onClick={() => create(t.id)}
								aria-label={`New ${t.name} lobby: ${t.blurb}`}
								className={cn(
									"group flex h-full w-full items-center gap-3 rounded-xl border bg-card px-3.5 py-3 text-left transition-colors",
									"hover:border-foreground/20 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
								)}
							>
								<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
									{busy ? (
										<Loader2 className="h-4 w-4 animate-spin" />
									) : (
										<Icon className="h-4 w-4" />
									)}
								</span>
								<span className="min-w-0 flex-1">
									<span className="flex items-baseline gap-2">
										<span className="truncate text-sm font-medium">
											{t.name}
										</span>
										<span className="shrink-0 font-mono text-xs tabular-nums text-subtle">
											{t.subMode}w
										</span>
									</span>
									<span className="block truncate text-xs text-muted-foreground">
										{t.blurb}
									</span>
								</span>
								<span
									className="inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] text-muted-foreground"
									title={rule.explain}
								>
									{rule.short}
									{t.winRule === "FIRST_PAST_POST" && ` ≥${t.minAccuracy}%`}
								</span>
								<ArrowRight className="hidden h-4 w-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 sm:block" />
							</button>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
