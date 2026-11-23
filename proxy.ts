import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// Optimistic check only (cookie presence); pages and hudson validate the
// session for real. Unauthenticated visitors are sent to login and returned
// to where they were going afterwards.
export async function proxy(request: NextRequest) {
	const sessionCookie =
		request.cookies.get("better-auth.session_token") ||
		request.cookies.get("__Secure-better-auth.session_token");

	if (!sessionCookie) {
		const loginUrl = new URL("/login", request.url);
		const { pathname, search } = request.nextUrl;
		loginUrl.searchParams.set("callbackURL", `${pathname}${search}`);
		return NextResponse.redirect(loginUrl);
	}

	return NextResponse.next();
}

export const config = {
	// The race list is public; joining a race room needs an account.
	matcher: ["/profile/:path*", "/settings/:path*", "/typing/race/:id+"],
};
