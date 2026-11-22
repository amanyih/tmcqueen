"use client";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { useUIStore } from "@/store";

export function Modal() {
	const { modal, closeModal } = useUIStore();

	return (
		<Dialog
			open={modal.isOpen}
			onOpenChange={() => (modal.isOpen ? closeModal() : null)}
		>
			<DialogContent className="sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle>{modal.title}</DialogTitle>
					<DialogDescription>{}</DialogDescription>
				</DialogHeader>
				<div>{modal.content}</div>
				<DialogFooter>
					<Button
						variant="secondary"
						onClick={() => (modal.isOpen ? closeModal() : null)}
					>
						Close
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
