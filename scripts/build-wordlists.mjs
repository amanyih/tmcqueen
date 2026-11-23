#!/usr/bin/env node
/**
 * Builds practice/race word lists from open frequency lists.
 *
 *   node scripts/build-wordlists.mjs [cacheDir]
 *
 * Source: FrequencyWords by Hermit Dave (content CC-BY-SA 4.0, derived from
 * OpenSubtitles). Offensive words are removed using the LDNOOBW lists
 * (CC-BY 4.0). Output: public/static/<language>.json and a copy for the race
 * server (../hudson/src/race/words). English and Amharic keep their
 * hand-curated lists.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cache = process.argv[2] ?? join(root, ".cache", "wordlists");
const languages = JSON.parse(
	readFileSync(join(root, "features/shared/languages.json"), "utf8"),
);
const LIMIT = 5000;
const FW = "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content";
const BAD = "https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/master";

// Hindi isn't in the 2018 50k set; its full list is.
const SOURCE_FILE = { hi: "2018/hi/hi_full.txt" };

const SCRIPT_RE = {
	Latin: /^[\p{Script=Latin}\p{M}]+$/u,
	Cyrillic: /^[\p{Script=Cyrillic}\p{M}]+$/u,
	Arabic: /^[\p{Script=Arabic}\p{M}]+$/u,
	Devanagari: /^[\p{Script=Devanagari}\p{M}]+$/u,
};

async function cached(name, url) {
	const path = join(cache, name);
	if (existsSync(path)) return readFileSync(path, "utf8");
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${url}: ${res.status}`);
	const text = await res.text();
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text);
	return text;
}

// The race server keeps its own copy of the registry.
const hudsonShared = join(root, "../hudson/src/shared");
if (existsSync(hudsonShared)) {
	writeFileSync(
		join(hudsonShared, "languages.json"),
		readFileSync(join(root, "features/shared/languages.json")),
	);
}

const english = new Set(
	JSON.parse(readFileSync(join(root, "public/static/english_10k.json"), "utf8"))
		.words.map((w) => w.toLowerCase()),
);

for (const lang of languages) {
	if (lang.id === "english" || lang.id === "amharic") continue;
	const source = SOURCE_FILE[lang.code] ?? `2018/${lang.code}/${lang.code}_50k.txt`;
	const raw = await cached(`${lang.code}.txt`, `${FW}/${source}`);
	let bad = new Set();
	try {
		const list = await cached(`bad/${lang.code}.txt`, `${BAD}/${lang.code}`);
		bad = new Set(list.split("\n").map((w) => w.trim().toLocaleLowerCase(lang.code)));
	} catch {
		// no list for this language
	}
	const pattern = SCRIPT_RE[lang.script];
	const seen = new Set();
	const words = [];
	for (const line of raw.split("\n")) {
		const word = line.split(" ")[0]?.trim().normalize("NFC").toLocaleLowerCase(lang.code);
		if (!word || seen.has(word)) continue;
		const length = Array.from(word).length;
		if (length < 2 || length > 15) continue;
		if (!pattern.test(word) || bad.has(word)) continue;
		// Arabic: drop the tatweel and words written with vowel marks (harakat).
		if (lang.script === "Arabic" && /[ـً-ْ]/.test(word)) continue;
		// Latin: skip interjections like "hmm"/"jj" (no vowel at all).
		if (
			lang.script === "Latin" &&
			!/[aeiouy]/.test(word.normalize("NFD").replace(/\p{M}/gu, ""))
		)
			continue;
		// Vietnamese subtitles carry many English names and words; native
		// words nearly always have a tone mark or đ, so drop plain-ASCII
		// words that are also common English.
		if (lang.code === "vi" && english.has(word) && /^[a-z]+$/.test(word))
			continue;
		seen.add(word);
		words.push(word);
		if (words.length >= LIMIT) break;
	}
	const out = {
		name: lang.id,
		code: lang.code,
		dir: lang.dir,
		orderedByFrequency: true,
		source: "FrequencyWords (Hermit Dave), OpenSubtitles 2018",
		license: "CC-BY-SA-4.0",
		words,
	};
	const json = `${JSON.stringify(out, null, "\t")}\n`;
	writeFileSync(join(root, "public/static", lang.file), json);
	const hudson = join(root, "../hudson/src/race/words");
	if (existsSync(hudson)) writeFileSync(join(hudson, lang.file), json);
	console.log(`${lang.id.padEnd(11)} ${words.length} words  e.g. ${words.slice(0, 8).join(" ")}`);
}
