"use client";
import { useUIStore } from "@/store";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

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
					<button
						type="button"
						className="bg-secondary py-2 px-4 rounded-md text-white hover:bg-secondary/90 cursor-pointer"
						onClick={() => (modal.isOpen ? closeModal() : null)}
					>
						Close
					</button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
