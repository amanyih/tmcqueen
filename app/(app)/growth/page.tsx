import { redirect } from "next/navigation";

/** Growth moved into the admin area. */
export default function GrowthPage() {
	redirect("/admin/growth");
}
