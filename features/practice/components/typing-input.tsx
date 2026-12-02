"use client";

import { MousePointerClick } from "lucide-react";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
} from "react";
import { cn } from "@/lib/utils";

export type TypingInputHandle = { focus: () => void };

/**
 * When an input event happened, on the `Date.now()` clock. The event's own
 * timestamp is high resolution and taken when the key was pressed, so a busy
 * render doesn't make a key look slow; it is moved onto the wall clock by
 * subtracting how long ago it was, never by mixing the two clocks directly.
 */
export function eventTime(event: { timeStamp: number }): number {
	const ago = performance.now() - event.timeStamp;
	return Date.now() - (Number.isFinite(ago) && ago > 0 && ago < 1000 ? ago : 0);
}

type Props = {
	/**
	 * `code` is the physical key (KeyboardEvent.code) when known; `at` is when
	 * it was pressed (see `eventTime`).
	 */
	onChar: (char: string, code?: string, at?: number) => void;
	onBackspace: (at?: number) => void;
	/** Ctrl/Alt/Cmd+Backspace: delete the word. Falls back to backspace. */
	onDeleteWord?: (at?: number) => void;
	onEscape?: () => void;
	disabled?: boolean;
	label: string;
	children: ReactNode;
	ref?: React.Ref<TypingInputHandle>;
};

const IGNORED_CHARS = /[\r\n\t]/;

/**
 * Captures typing through a visually hidden textarea so that IME
 * composition (e.g. Amharic keyboards) and mobile keyboards work. Clicking the
 * area or pressing a printable key anywhere on the page focuses it.
 */
export function TypingInput({
	onChar,
	onBackspace,
	onDeleteWord,
	onEscape,
	disabled,
	label,
	children,
	ref,
}: Props) {
	const inputRef = useRef<HTMLTextAreaElement>(null);
	const composing = useRef(false);
	/** Physical key of the last keydown, attached to the char it produces. */
	const lastCode = useRef<string | undefined>(undefined);
	const lastTab = useRef(0);
	const [focused, setFocused] = useState(false);

	const focus = useCallback(() => inputRef.current?.focus(), []);
	useImperativeHandle(ref, () => ({ focus }), [focus]);

	useEffect(() => {
		if (!disabled) focus();
	}, [disabled, focus]);

	// Typing anywhere on the page (outside other inputs) jumps into the test.
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (disabled || event.ctrlKey || event.metaKey || event.altKey) return;
			const target = event.target as HTMLElement | null;
			if (
				target?.closest(
					"input, textarea, select, button, [contenteditable], [role=dialog], [role=menu], [role=listbox]",
				)
			) {
				return;
			}
			if (event.key.length === 1) focus();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [disabled, focus]);

	const flush = (element: HTMLTextAreaElement, at: number) => {
		const value = element.value;
		element.value = "";
		if (disabled) return;
		const chars = Array.from(value);
		chars.forEach((char, i) => {
			if (IGNORED_CHARS.test(char)) return;
			// Only a single typed char maps cleanly to the key that was pressed.
			onChar(
				char,
				chars.length === 1 && i === 0 ? lastCode.current : undefined,
				at,
			);
		});
		lastCode.current = undefined;
	};

	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents: keyboard users type directly into the focused textarea
		// biome-ignore lint/a11y/noStaticElementInteractions: click only forwards focus to the textarea
		<div className="relative w-full" onClick={focus}>
			<textarea
				ref={inputRef}
				aria-label={label}
				autoCapitalize="off"
				autoComplete="off"
				autoCorrect="off"
				spellCheck={false}
				className="absolute inset-0 h-px w-px opacity-0 pointer-events-none"
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
				onKeyDown={(event) => {
					lastCode.current = event.code || undefined;
					if (event.key === "Escape") {
						event.preventDefault();
						onEscape?.();
					} else if (event.key === "Backspace" && !composing.current) {
						event.preventDefault();
						if (disabled) return;
						// Word delete like any text field: Ctrl (Win/Linux), Option or Cmd (Mac).
						if (
							(event.ctrlKey || event.altKey || event.metaKey) &&
							onDeleteWord
						) {
							onDeleteWord(eventTime(event));
						} else onBackspace(eventTime(event));
					} else if (event.key === "Tab") {
						// Keep focus in the test; Tab then Enter restarts.
						event.preventDefault();
						lastTab.current = Date.now();
					} else if (event.key === "Enter") {
						event.preventDefault();
						if (Date.now() - lastTab.current < 1000) onEscape?.();
					}
				}}
				// Tests are typed, not pasted (middle-click paste included).
				onPaste={(event) => event.preventDefault()}
				onDrop={(event) => event.preventDefault()}
				onCompositionStart={() => {
					composing.current = true;
				}}
				onCompositionEnd={(event) => {
					composing.current = false;
					flush(event.currentTarget, eventTime(event));
				}}
				onInput={(event) => {
					if (composing.current) return;
					flush(event.currentTarget, eventTime(event));
				}}
			/>
			<div
				className={cn(
					"transition-[filter,opacity] duration-200",
					!focused && !disabled && "blur-sm opacity-60",
				)}
			>
				{children}
			</div>
			{!focused && !disabled && (
				<div className="absolute inset-0 flex cursor-pointer items-center justify-center gap-2 bg-background/40 text-sm font-medium text-foreground backdrop-blur-[3px]">
					<MousePointerClick className="h-4 w-4" />
					Click here or start typing to focus
				</div>
			)}
		</div>
	);
}
