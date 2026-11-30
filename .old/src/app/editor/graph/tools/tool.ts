import { GraphEditor } from "../graph-editor";
import { Action, type ActionType } from "../../../actions";
import type { Shortcut, ShortcutKey } from "../../../actions/shortcut";

export type ToolOptions<T extends readonly ShortcutKey[]> = {
	shortcut?: Shortcut<T> | T | undefined;
};

type ToolMeta<T extends Shortcut<any>> = {
	readonly name: string;
	readonly shortcut: T | undefined;
};

const META = Symbol();
const REGISTRY = Symbol();

export abstract class Tool {
	private static readonly [REGISTRY] = new Set<ToolType>();

	private static [META]?: ToolMeta<any>;

	public static readonly register = <const T extends readonly ShortcutKey[]>(name: string, { shortcut }: ToolOptions<T> = {}) => (target: ToolType, ctx: ClassDecoratorContext) => {
		Tool[REGISTRY].add(Object.assign(target, {
			[META]: {
				name,
				shortcut
			}
		}));
		Action.register(() => GraphEditor, name, { shortcut })(createSelectActionClass(target), ctx);
	}

	public static getAll(): Array<ToolType> {
		return Array.from(Tool[REGISTRY]);
	}

	protected readonly editor: GraphEditor;

	public static get toolName() { return this[META]?.name ?? this.name; }
	public static get shortcut() { return this[META]?.shortcut; }

	public get toolName() { return (this.constructor as any).toolName; }

	public constructor(editor: GraphEditor) {
		this.editor = editor;
	}

	public execute<Args extends any[]>(actionType: ActionType<GraphEditor, Args>, ...args: Args): boolean {
		return this.editor.actions.execute(actionType, ...args);
	}

	public onMouseDown?(_e: MouseEvent): any;
	public onMouseUp?(_e: MouseEvent): any;
	public onMouseMove?(_e: MouseEvent): any;
	public onKeyDown?(_e: MouseEvent): any;
	public onKeyUp?(_e: MouseEvent): any;
}

const createSelectActionClass = (tool: ToolType<any>) => class extends Action<GraphEditor> {
	public override exec() {
		this.target.tools.setActive(tool);
	}
} as ActionType<GraphEditor, any>;

export interface ToolType<T extends Tool = Tool> {
	new(editor: GraphEditor): T;

	get toolName(): string;
	get shortcut(): ShortcutKey[] | undefined;
};