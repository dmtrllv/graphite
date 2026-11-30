import { assert } from "@utils";
import type { ActionManager } from "./manager";
import type { ShortcutKey } from "./shortcut";

const META = Symbol();
const REGISTRY = Symbol();

type ActionRegisterOptions = Partial<Omit<ActionMeta, "id">>;

export type ActionMeta = {
	readonly id: string;
	readonly history: boolean;
	readonly shortcut: ShortcutKey[] | null;
	readonly target: () => TargetType;
};

type TargetType<T = any> = new (...args: any[]) => T;

export abstract class Action<T> {
	private static readonly [REGISTRY] = new Set<ActionType<any>>();

	private static [META]?: ActionMeta;

	public static getAll(): Array<ActionType<any>> {
		return Array.from(Action[REGISTRY]);
	}

	public static register<T>(target: () => TargetType<T>, id: string, { shortcut = null, history = false }: ActionRegisterOptions = {}): (target: ActionType<T, any>, context: ClassDecoratorContext) => any {
		return (ActionClass) => {
			Action[REGISTRY].add(Object.assign(ActionClass, {
				[META]: {
					id,
					target,
					shortcut,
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

	public static get shortcut(): string[] | null {
		return this[META]?.shortcut ?? null;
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
	get shortcut(): string[] | null;
	get targetType(): TargetType;
};