import type { Config } from "tailwindcss";

const config = {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
		"./features/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: "1rem",
			screens: {
				"2xl": "1400px",
			},
		},
		extend: {
			fontFamily: {
				sans: [
					"var(--font-geist-sans)",
					"ui-sans-serif",
					"system-ui",
					"sans-serif",
				],
				mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
			},
			colors: {
				surface: "hsl(var(--surface-2))",
				subtle: "hsl(var(--text-subtle))",
				pending: "hsl(var(--text-pending))",
				caret: "hsl(var(--caret))",
				error: "hsl(var(--error))",
				gold: "hsl(var(--gold))",
				silver: "hsl(var(--silver))",
				bronze: "hsl(var(--bronze))",
				chart: {
					1: "hsl(var(--chart-1))",
					2: "hsl(var(--chart-2))",
					3: "hsl(var(--chart-3))",
					4: "hsl(var(--chart-4))",
					5: "hsl(var(--chart-5))",
				},
				border: "hsl(var(--border))",
				input: "hsl(var(--input))",
				ring: "hsl(var(--ring))",
				background: "hsl(var(--background))",
				foreground: "hsl(var(--foreground))",
				primary: {
					DEFAULT: "hsl(var(--primary))",
					foreground: "hsl(var(--primary-foreground))",
				},
				secondary: {
					DEFAULT: "hsl(var(--secondary))",
					foreground: "hsl(var(--secondary-foreground))",
				},
				success: "hsl(var(--success))",
				destructive: {
					DEFAULT: "hsl(var(--destructive))",
					foreground: "hsl(var(--destructive-foreground))",
				},
				muted: {
					DEFAULT: "hsl(var(--muted))",
					foreground: "hsl(var(--muted-foreground))",
				},
				accent: {
					DEFAULT: "hsl(var(--accent))",
					foreground: "hsl(var(--accent-foreground))",
				},
				popover: {
					DEFAULT: "hsl(var(--popover))",
					foreground: "hsl(var(--popover-foreground))",
				},
				card: {
					DEFAULT: "hsl(var(--card))",
					foreground: "hsl(var(--card-foreground))",
				},
			},
			borderRadius: {
				lg: "var(--radius)",
				md: "calc(var(--radius) - 2px)",
				sm: "calc(var(--radius) - 4px)",
			},
			keyframes: {
				"accordion-down": {
					from: { height: "0" },
					to: { height: "var(--radix-accordion-content-height)" },
				},
				"accordion-up": {
					from: { height: "var(--radix-accordion-content-height)" },
					to: { height: "0" },
				},
				"fade-up": {
					from: { opacity: "0", transform: "translateY(6px)" },
					to: { opacity: "1", transform: "translateY(0)" },
				},
				countdown: {
					"0%": { opacity: "0", transform: "scale(1.6)" },
					"25%": { opacity: "1", transform: "scale(1)" },
					"80%": { opacity: "1" },
					"100%": { opacity: "0.15", transform: "scale(0.9)" },
				},
				confetti: {
					"0%": { transform: "translate3d(0,0,0) rotate(0deg)", opacity: "1" },
					"100%": {
						transform: "translate3d(var(--drift),105vh,0) rotate(var(--spin))",
						opacity: "0.9",
					},
				},
				"speed-lines": {
					from: { backgroundPosition: "0 0" },
					to: { backgroundPosition: "-520px 0" },
				},
				streak: {
					"0%": { transform: "translateX(-30vw)", opacity: "0" },
					"10%": { opacity: "1" },
					"90%": { opacity: "1" },
					"100%": { transform: "translateX(110vw)", opacity: "0" },
				},
				marquee: {
					from: { transform: "translateX(0)" },
					to: { transform: "translateX(-50%)" },
				},
				lap: {
					"0%": { left: "0%", opacity: "0" },
					"8%": { opacity: "1" },
					"92%": { opacity: "1" },
					"100%": { left: "100%", opacity: "0" },
				},
				"pop-in": {
					"0%": { opacity: "0", transform: "scale(0.92) translateY(8px)" },
					"100%": { opacity: "1", transform: "scale(1) translateY(0)" },
				},
			},
			animation: {
				"fade-up": "fade-up 0.35s cubic-bezier(0.2, 0.7, 0.2, 1) both",
				countdown: "countdown 1s cubic-bezier(0.2, 0.7, 0.2, 1) both",
				confetti: "confetti 2.4s cubic-bezier(0.3, 0.6, 0.5, 1) forwards",
				lap: "lap 6s linear infinite",
				"speed-lines": "speed-lines 1.6s linear infinite",
				streak: "streak 2.8s cubic-bezier(0.5, 0, 0.6, 1) infinite",
				marquee: "marquee 40s linear infinite",
				"pop-in": "pop-in 0.4s cubic-bezier(0.2, 0.9, 0.3, 1.2) both",
				"accordion-down": "accordion-down 0.2s ease-out",
				"accordion-up": "accordion-up 0.2s ease-out",
			},
		},
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;

export default config;
