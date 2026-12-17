import type { Metadata } from "next";
import { GrowthView } from "@/features/admin/growth-view";

export const metadata: Metadata = { title: "Growth · Admin" };

export default function Page() {
	return <GrowthView />;
}
