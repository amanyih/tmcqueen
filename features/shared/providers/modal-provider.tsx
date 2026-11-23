"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Modal } from "@/features/shared/components";
import { useUIStore } from "@/store";

export const ModalProvider = ({ children }: { children: React.ReactNode }) => {
	const pathname = usePathname();
	const closeModal = useUIStore((s) => s.closeModal);

	// The modal lives in the root layout, so close it whenever the route changes
	// (e.g. a link inside it was followed).
	useEffect(() => {
		if (pathname) closeModal();
	}, [pathname, closeModal]);

	return (
		<>
			{children}
			<Modal />
		</>
	);
};
