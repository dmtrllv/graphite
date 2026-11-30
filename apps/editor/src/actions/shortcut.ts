import type { ActionManager } from "./manager";
import type { AlphaNumeric } from "@graphite/utils";
import { useEvent } from "../ui/hooks";

export const Modifiers = [
	"Alt",
	"Ctrl",
	"Shift",
	"Meta",
] as const;

export type ModifierKey = (typeof Modifiers)[number];

export type KeyboardSymbols = (typeof codeMap)[keyof typeof codeMap];

export type ShortcutKey = AlphaNumeric | KeyboardSymbols | ModifierKey;

export type Shortcut<T extends readonly ShortcutKey[] = readonly ShortcutKey[]> =
	T extends readonly [infer First extends ShortcutKey, ...infer Rest extends ShortcutKey[]]
	? Rest extends readonly []
	? `${First}`
	: `${First}+${Shortcut<Rest>}`
	: string;

export const createShortcut = <const T extends readonly ShortcutKey[] = any>(keys: T): Shortcut<T> => {
	const modifiers = keys.filter((key) => Modifiers.includes(key as ModifierKey)).sort();
	const regular = keys.filter((key) => !Modifiers.includes(key as ModifierKey));

	return [...modifiers, ...regular].join(" + ") as Shortcut<T>;
};

const codeMap = {
	"control": "Ctrl",
	"alt": "Alt",
	"meta": "Meta",
	"shift": "Shift",
	"escape": "Escape",
	"space": "Space",
	",": "Comma",
	"<": "Comma",
	".": "Dot",
	">": "Dot",
	"/": "Slash",
	"?": "Slash",
	"\\": "Backslash",
	"|": "Backslash",
	";": "Semicolon",
	":": "Semicolon",
	"'": "Quote",
	"\"": "Quote",
	"[": "Left-Bracket",
	"{": "Left-Bracket",
	"]": "Right-Bracket",
	"}": "Right-Bracket",
	"=": "Equals",
	"+": "Equals",
	"-": "Minus",
	"_": "Minus",
} as const;

const parseEventKey = (key: string): ShortcutKey => {
	key = key.toLowerCase();
	return (key in codeMap ? codeMap[key as keyof typeof codeMap] : key) as ShortcutKey;
};

export class ShortcutHandler {
	private readonly manager: ActionManager<any>;

	private readonly down = new Set<ShortcutKey>();

	public constructor(manager: ActionManager<any>) {
		this.manager = manager;
	}

	private readonly onKeyDown = (e: KeyboardEvent) => {
		const key = parseEventKey(e.key);
		if (!this.down.has(key)) {
			this.down.add(key);
			if (this.manager.executeShortcut(createShortcut(Array.from(this.down)))) {
				e.stopImmediatePropagation();
				e.preventDefault();
			}
		}
	}

	private readonly onKeyUp = (e: KeyboardEvent) => {
		this.down.delete(parseEventKey(e.key));
	}

	private readonly onBlur = () => {
		this.down.clear();
	}

	public readonly useEvents = () => {
		useEvent("keydown", this.onKeyDown);
		useEvent("keyup", this.onKeyUp);
		useEvent("blur", this.onBlur);
	}
}