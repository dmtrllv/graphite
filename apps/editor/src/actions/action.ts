import { assert } from "@graphite/utils";
import type { ActionManager } from "./manager";
import { createShortcut, type Shortcut, type ShortcutKey } from "./shortcut";

const META = Symbol();
const REGISTRY = Symbol();

export type ActionRegisterOptions<T extends readonly ShortcutKey[]> = {
	readonly history?: boolean;
	readonly shortcut?: T | Shortcut<T> | undefined;
};

export type ActionMeta<T extends Shortcut<any>> = {
	readonly id: string;
	readonly history: boolean;
	readonly shortcut: T | undefined;
	readonly target: () => TargetType;
};

type TargetType<T = any> = new (...args: any[]) => T;

export abstract class Action<T> {
	private static readonly [REGISTRY] = new Set<ActionType<any>>();

	private static [META]?: ActionMeta<any>;

	public static getAll(): Array<ActionType<any>> {
		return Array.from(Action[REGISTRY]);
	}

	public static register<T, S extends readonly ShortcutKey[]>(target: () => TargetType<T>, id: string, { shortcut, history = false }: ActionRegisterOptions<S> = {}): (target: ActionType<T, any>, context: ClassDecoratorContext) => any {
		return (ActionClass) => {
			Action[REGISTRY].add(Object.assign(ActionClass, {
				[META]: {
					id,
					target,
					shortcut: Array.isArray(shortcut) ? createShortcut(shortcut) : shortcut,
					history
				}
			}));
		};
	}

	public static get id() {
		return this[META]?.id ?? this.name.toLowerCase();
	}

	public static get usesHistory(): boolean {
		return this[META]?.history ?? false;
	}

	public static get shortcut(): Shortcut<any> | undefined {
		return this[META]?.shortcut;
	}

	public static get targetType(): TargetType {
		return assert.notNull(this[META]?.target?.());
	}

	protected readonly manager: ActionManager<T>;

	protected get target(): T { return this.manager.target; }

	public constructor(manager: ActionManager<T>) {
		this.manager = manager;
	}

	public abstract exec(): void;
	public undo?(): void;
}

export type ActionType<T, Args extends any[] = any[]> = {
	new(manager: ActionManager<T>, ...args: Args): Action<T>;

	get id(): string;
	get usesHistory(): boolean;
	get shortcut(): Shortcut<any> | undefined;
	get targetType(): TargetType;
};

export const isActionType = (type: any): type is ActionType<any, any> => type && ("targetType" in type);
