import type { Metadata } from "next";
import { RacesView } from "@/features/admin/races-view";

export const metadata: Metadata = { title: "Races · Admin" };

export default function Page() {
	return <RacesView />;
}
