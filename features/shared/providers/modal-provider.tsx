"use client";

import { Modal } from "@/features/shared/components";

export const ModalProvider = ({ children }: { children: React.ReactNode }) => {
	return (
		<>
			{children}
			<Modal />
		</>
	);
};
