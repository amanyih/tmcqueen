#!/usr/bin/env node
/**
 * Builds "Real text" passages from public-domain books (Project Gutenberg).
 *
 *   node scripts/build-texts.mjs <booksDir>
 *
 * <booksDir> holds the plain-text books named `<code>-<gutenbergId>.txt`
 * (UTF-8 or Latin-1). Paragraphs are cleaned up for typing (straight
 * quotes, plain dashes, no footnote marks) and sorted by length into short,
 * medium and long passages. Output: public/static/texts/<code>.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const booksDir = process.argv[2];
if (!booksDir) {
	console.error("usage: node scripts/build-texts.mjs <booksDir>");
	process.exit(1);
}

const BOOKS = [
	{ code: "en", id: 1342, title: "Pride and Prejudice", author: "Jane Austen" },
	{ code: "en", id: 1661, title: "The Adventures of Sherlock Holmes", author: "Arthur Conan Doyle" },
	{ code: "en", id: 84, title: "Frankenstein", author: "Mary Shelley" },
	{ code: "es", id: 2000, title: "Don Quijote de la Mancha", author: "Miguel de Cervantes" },
	{ code: "es", id: 17013, title: "Fortunata y Jacinta", author: "Benito Pérez Galdós" },
	{ code: "fr", id: 800, title: "Le Tour du monde en quatre-vingts jours", author: "Jules Verne" },
	{ code: "fr", id: 4650, title: "Candide", author: "Voltaire" },
	{ code: "de", id: 22367, title: "Die Verwandlung", author: "Franz Kafka" },
	{ code: "de", id: 2407, title: "Die Leiden des jungen Werther", author: "Johann Wolfgang von Goethe" },
	{ code: "pt", id: 55752, title: "Dom Casmurro", author: "Machado de Assis" },
	{ code: "it", id: 45334, title: "I promessi sposi", author: "Alessandro Manzoni" },
	{ code: "nl", id: 11024, title: "Max Havelaar", author: "Multatuli" },
];

const BUCKETS = { short: [12, 30], medium: [31, 70], long: [71, 160] };
const PER_BUCKET = 80;

function decode(buffer) {
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
	} catch {
		return new TextDecoder("latin1").decode(buffer);
	}
}

function body(text) {
	const start = text.search(/\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/i);
	const end = text.search(/\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG/i);
	return text.slice(start < 0 ? 0 : text.indexOf("\n", start) + 1, end < 0 ? undefined : end);
}

function clean(paragraph, code) {
	const french = code === "fr";
	return paragraph
		.replace(/\r/g, "")
		.replace(/[\u00a0\u202f]/g, " ")
		.replace(french ? /«\s+/g : /$^/, "«") // French spacing inside « »
		.replace(french ? /\s+»/g : /$^/, "»")
		.replace(/[“”„‟«»]/g, '"')
		.replace(/[‘’‚‛`´]/g, "'")
		.replace(/[—–―]/g, "-")
		.replace(/…/g, "...")
		.replace(/_/g, "")
		.replace(/[  ]/g, " ")
		.replace(/\s+/g, " ")
		.replace(/ ([;:!?])/g, "$1")
		.trim();
}

const ALLOWED = /^[\p{L}\p{M} .,;:!?'"()-]+$/u;

function usable(p) {
	if (!ALLOWED.test(p)) return false; // digits, brackets, symbols, footnotes
	if (!/[.!?"]$/.test(p)) return false;
	const letters = p.replace(/[^\p{L}]/gu, "");
	const upper = letters.replace(/[^\p{Lu}]/gu, "");
	if (upper.length > letters.length * 0.3) return false; // headings
	if (/--|\.\.\.\./.test(p)) return false;
	const quotes = (p.match(/"/g) ?? []).length;
	return quotes % 2 === 0;
}

/** Deterministic shuffle so rebuilding gives the same passages. */
function shuffle(items, seed) {
	let s = seed;
	const rand = () => {
		s = (s * 1664525 + 1013904223) % 2 ** 32;
		return s / 2 ** 32;
	};
	const out = items.slice();
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rand() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

const byLanguage = new Map();
for (const book of BOOKS) {
	const raw = decode(readFileSync(join(booksDir, `${book.code}-${book.id}.txt`)));
	const paragraphs = body(raw)
		.split(/\r?\n\s*\r?\n/)
		.map((p) => clean(p, book.code))
		.filter(usable);
	const entry = byLanguage.get(book.code) ?? { sources: [], passages: [] };
	const source = entry.sources.length;
	entry.sources.push({ title: book.title, author: book.author });
	for (const text of paragraphs) entry.passages.push({ text, source });
	byLanguage.set(book.code, entry);
}

mkdirSync(join(root, "public/static/texts"), { recursive: true });
for (const [code, { sources, passages }] of byLanguage) {
	const out = {
		code,
		license: "Public domain (Project Gutenberg)",
		sources,
	};
	for (const [name, [min, max]] of Object.entries(BUCKETS)) {
		const fit = passages.filter((p) => {
			const words = p.text.split(" ").length;
			return words >= min && words <= max;
		});
		out[name] = shuffle(fit, code.charCodeAt(0) * 31 + min)
			.slice(0, PER_BUCKET)
			.map((p) => [p.text, p.source]);
	}
	writeFileSync(
		join(root, "public/static/texts", `${code}.json`),
		`${JSON.stringify(out)}\n`,
	);
	console.log(
		code,
		Object.keys(BUCKETS)
			.map((b) => `${b} ${out[b].length}`)
			.join(" · "),
		"|",
		out.short[0]?.[0],
	);
}
