import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pkg from "./package.json" with { type: "json" };

const projectRoot = dirname(fileURLToPath(import.meta.url));
const dev = process.env.NODE_ENV !== "production";

/** Origins of a URL in both its http(s) and ws(s) forms (Socket.IO). */
function origins(url) {
	if (!url) return [];
	try {
		const { protocol, host } = new URL(url);
		const ws = protocol === "https:" ? "wss:" : "ws:";
		return [`${protocol}//${host}`, `${ws}//${host}`];
	} catch {
		return [];
	}
}

const api = [
	...origins(process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:5000/api"),
	...origins(process.env.NEXT_PUBLIC_SOCKET_URL),
];

/**
 * Content-Security-Policy. Scripts and styles allow inline code because
 * Next.js hydration and the no-flash theme script are inline (a nonce would
 * make every page dynamic). Everything else is locked to this site and the
 * API: no plugins, no framing, no foreign forms or base URLs.
 */
const csp = [
	"default-src 'self'",
	`script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
	"style-src 'self' 'unsafe-inline'",
	// Avatars can be any https image.
	"img-src 'self' data: blob: https:",
	"font-src 'self' data:",
	"media-src 'self'",
	`connect-src 'self' ${[...new Set(api)].join(" ")}${dev ? " ws: wss:" : ""}`,
	"worker-src 'self' blob:",
	"manifest-src 'self'",
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
	...(dev ? [] : ["upgrade-insecure-requests"]),
	// Violations are reported only where CSP_REPORT_URI says (e.g. Sentry's
	// security endpoint for the project).
	...(process.env.CSP_REPORT_URI
		? [`report-uri ${process.env.CSP_REPORT_URI}`, "report-to csp"]
		: []),
].join("; ");

const securityHeaders = [
	{ key: "Content-Security-Policy", value: csp },
	...(process.env.CSP_REPORT_URI
		? [
				{
					key: "Reporting-Endpoints",
					value: `csp="${process.env.CSP_REPORT_URI}"`,
				},
			]
		: []),
	// Browsers only honour this over HTTPS, so it's safe to always send.
	{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
	{ key: "X-Content-Type-Options", value: "nosniff" },
	{ key: "X-Frame-Options", value: "DENY" },
	{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
	{ key: "Cross-Origin-Opener-Policy", value: "same-origin" },
	{
		key: "Permissions-Policy",
		value:
			"camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), browsing-topics=()",
	},
];

/** @type {import('next').NextConfig} */
const nextConfig = {
	outputFileTracingRoot: projectRoot,
	// The build's name in browser error reports (GIT_SHA from the image build).
	env: {
		NEXT_PUBLIC_RELEASE: process.env.GIT_SHA || `tmcqueen@${pkg.version}`,
	},
	// Loaded by Node at runtime, not bundled (they patch modules as they load).
	serverExternalPackages: [
		"@opentelemetry/sdk-node",
		"@opentelemetry/instrumentation-http",
		"@opentelemetry/instrumentation-pg",
		"@opentelemetry/instrumentation-runtime-node",
		"@opentelemetry/instrumentation-undici",
		"@sentry/node",
	],
	poweredByHeader: false,
	turbopack: {
		root: projectRoot,
	},
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "i.pravatar.cc",
			},
		],
	},
	headers: async () => [
		{ source: "/:path*", headers: securityHeaders },
		{
			source: "/videos/:path*",
			headers: [
				{
					key: "Cache-Control",
					value: "public, max-age=31536000, immutable",
				},
			],
		},
	],
};

export default nextConfig;
