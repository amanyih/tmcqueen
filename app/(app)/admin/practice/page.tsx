import type { Metadata } from "next";
import { PracticeView } from "@/features/admin/practice-view";

export const metadata: Metadata = { title: "Practice · Admin" };

export default function Page() {
	return <PracticeView />;
}
