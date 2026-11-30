import { extract } from "@utils/array";
import type { ActionManager } from "./manager";
import type { AlphaNumeric } from "@utils";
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

export const normalizeShortcuts = (keys: string[]): string => {
	const modifiers = extract(keys, (key) => Modifiers.includes(key as any)).sort();
	return [...modifiers, ...keys.sort()].join("+")
};

const codeMap = {
	"control": "Ctrl",
	"alt": "Alt",
	"meta": "Meta",
	"shift": "Shift",
	"escape": "Escape",
	"space": "Space",
	",": "Comma",
	".": "Dot",
	"/": "Slash",
	"\\": "Backslash",
	";": "Semicolon",
	"'": "Quote",
	"[": "Left-Bracket",
	"]": "Right-Bracket",
	"=": "Equals",
	"-": "Minus",
} as const;

const parseEventKey = (key: string): ShortcutKey => {
	key = key.toLowerCase();
	return (key in codeMap ? codeMap[key as keyof typeof codeMap] : key) as ShortcutKey;
};

export class ShortcutHandler {
	private readonly manager: ActionManager<any>;

	private readonly down = new Set<string>();

	public constructor(manager: ActionManager<any>) {
		this.manager = manager;
	}

	private readonly onKeyDown = (e: KeyboardEvent) => {
		const key = parseEventKey(e.key);
		if (!this.down.has(key)) {
			this.down.add(key);
			if (this.manager.executeShortcut(normalizeShortcuts(Array.from(this.down)))) {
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