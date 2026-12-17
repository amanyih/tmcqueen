import type { Metadata } from "next";
import { RetentionView } from "@/features/admin/retention-view";

export const metadata: Metadata = { title: "Retention · Admin" };

export default function Page() {
	return <RetentionView />;
}
