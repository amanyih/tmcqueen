import { cn } from "@/lib/utils";

export type FormMessageState = { kind: "error" | "success"; text: string };

export function FormMessage({ message }: { message: FormMessageState | null }) {
	if (!message) return null;
	return (
		<p
			role={message.kind === "error" ? "alert" : "status"}
			className={cn(
				"text-sm",
				message.kind === "error" ? "text-destructive" : "text-primary",
			)}
		>
			{message.text}
		</p>
	);
}
