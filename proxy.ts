import { type NextRequest, NextResponse } from "next/server";

const _protectedRoutes = ["/"];
const _publicRoutes = [];
const _authRoutes = ["/login", "/signup"];

export default async function proxy(req: NextRequest) {
	const _cookie = req.cookies.get("access_token");

	const _path = req.nextUrl.pathname;

	//TODO: uncomment this
	// if (!cookie && protectedRoutes.includes(path)) {
	//   return NextResponse.redirect(new URL("/login", req.nextUrl));
	// }

	// if (cookie && authRoutes.includes(path)) {
	//   return NextResponse.redirect(new URL("/typing/practice", req.nextUrl));
	// }

	return NextResponse.next();
}
