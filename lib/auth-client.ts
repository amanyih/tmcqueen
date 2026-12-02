import {
	anonymousClient,
	jwtClient,
	twoFactorClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
	baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
	plugins: [
		jwtClient(),
		anonymousClient(),
		// The login form shows its own code step (see login-form.tsx).
		twoFactorClient(),
	],
});
