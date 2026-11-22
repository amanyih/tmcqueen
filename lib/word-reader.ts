import type { WordsRequest } from "@/types";

function getRandomIndices(wordCount: number, count: number): number[] {
	if (wordCount <= 0 || count <= 0) {
		return [];
	}

	const indices = new Set<number>();
	const targetCount = Math.min(Math.floor(count), wordCount);

	while (indices.size < targetCount) {
		indices.add(Math.floor(Math.random() * wordCount));
	}
	return Array.from(indices);
}

const languageFiles: Record<string, string> = {
	amharic: "amharic.json",
	english: "english_10k.json",
	english_10k: "english_10k.json",
};

async function readJson(filename: string) {
	try {
		const response = await fetch(
			`/static/${languageFiles[filename] || filename}`,
		);
		if (!response.ok) {
			throw new Error(`Failed to fetch language data: ${response.statusText}`);
		}

		const jsonData = await response.json();

		return jsonData;
	} catch (_err) {
		return {
			words: [],
		};
	}
}

const punctuationChars = [".", ",", "!", "?"];
const numberChars = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

function addPunctuationToWords(words: string[], count: number): string[] {
	const wordsWithPunctuation = [...words];
	const punctuationIndices = getRandomIndices(words.length, count);

	punctuationIndices.forEach((index) => {
		const punctuation =
			punctuationChars[Math.floor(Math.random() * punctuationChars.length)];
		wordsWithPunctuation[index] = wordsWithPunctuation[index] + punctuation;
	});

	return wordsWithPunctuation;
}

function insertNumbersIntoWords(words: string[], count: number): string[] {
	const wordsWithNumbers = [...words];
	const numberIndices = getRandomIndices(words.length, count);

	numberIndices.forEach((index) => {
		const number = numberChars[Math.floor(Math.random() * numberChars.length)];
		wordsWithNumbers.splice(index, 0, number);
	});

	return wordsWithNumbers;
}

export async function getWords(req: WordsRequest): Promise<string[]> {
	const jsonData = await readJson(req.language);

	const words = ((jsonData.words as string[]) || []).filter(Boolean);

	if (words.length === 0) {
		return ["ready", "set", "type"];
	}

	let random_words = [...words]
		.sort(() => 0.5 - Math.random())
		.slice(0, req.count);

	while (random_words.length < req.count) {
		random_words.push(
			...random_words.slice(0, req.count - random_words.length),
		);
	}

	if (req.punctuation) {
		random_words = addPunctuationToWords(random_words, req.count / 5);
	}

	if (req.numbers) {
		random_words = insertNumbersIntoWords(random_words, req.count / 5);
	}

	return random_words;
}
