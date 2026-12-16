import { resolve } from "node:path";
import { defineConfig } from "wxt";

// Where results go when the browser is linked (tests point these elsewhere).
const API = (
	process.env.WXT_KEYS_API || "https://api-keys.amanuelh.com/api"
).replace(/\/$/, "");

// The extension lives inside the site's repo so it types with the very same
// engine and scoring. Its source root is the site's root, so "@/..." means
// exactly what it means in the site; its own code stays in this folder.
export default defineConfig({
	srcDir: "..",
	entrypointsDir: "extension/entrypoints",
	publicDir: resolve(__dirname, "public"),
	outDir: resolve(__dirname, process.env.KEYS_OUT_DIR || ".output"),
	manifest: {
		name: "Keys: type what you read",
		short_name: "Keys",
		description:
			"Practise typing on any page: select text and type it in place, or take a quick test from the toolbar.",
		permissions: ["activeTab", "contextMenus", "storage"],
		host_permissions: [`${new URL(API).origin}/*`],
		commands: {
			"type-selection": {
				suggested_key: { default: "Alt+Shift+K" },
				description:
					"Type the selected text (or the paragraph under the pointer)",
			},
		},
		web_accessible_resources: [
			{ resources: ["fonts/*.woff2"], matches: ["<all_urls>"] },
		],
	},
});
