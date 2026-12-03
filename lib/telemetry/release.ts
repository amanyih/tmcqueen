import pkg from "@/package.json";

type Env = Record<string, string | undefined>;

/** The build: its commit when known (GIT_SHA), else the package version. */
export function release(env: Env = process.env) {
	return env.GIT_SHA || `tmcqueen@${pkg.version}`;
}
