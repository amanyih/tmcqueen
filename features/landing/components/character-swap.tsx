"use client";

import { useEffect, useState } from "react";

interface CharacterSwapProps {
	text: string;
}

export const CharacterSwap = ({ text }: CharacterSwapProps) => {
	const [displayText, setDisplayText] = useState(text);
	const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";

	useEffect(() => {
		let iteration = 0;
		const interval = setInterval(() => {
			setDisplayText((prev) =>
				prev
					.split("")
					.map((_char, index) => {
						if (index < iteration) return text[index];
						return characters[Math.floor(Math.random() * characters.length)];
					})
					.join(""),
			);

			if (iteration >= text.length) clearInterval(interval);
			iteration += 1 / 3;
		}, 40);
		return () => clearInterval(interval);
	}, [text]);

	return <span>{displayText}</span>;
};
