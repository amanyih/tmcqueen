import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
	},
	test: {
		exclude: ["tests/**", "extension/**", "node_modules/**", ".next/**"],
	},
});
