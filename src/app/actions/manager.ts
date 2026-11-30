import { Action, type ActionType } from "./action";
import { normalizeShortcuts } from "./shortcut";

export type ActionOptions = {
	shortcut?: string[];
	history?: boolean;
};

export class ActionManager<T> {
	public readonly target: T;
	public readonly id: string;

	private _activeManager: ActionManager<any> | null = null;
	private history: Action<T>[] = [];

	private readonly actions: ActionType<any, any[]>[];
	private readonly shortcutActions: Record<string, ActionType<any, any[]>> = {};

	public constructor(target: T, id: string) {
		this.target = target;
		this.id = id;
		this.actions = Action.getAll().filter(action => {
			if (target instanceof action.targetType) {
				if (action.shortcut) {
					const shortcut = normalizeShortcuts(action.shortcut);
					if (shortcut in this.shortcutActions) {
						console.warn(`Duplicate shortcut ${shortcut}!`);
					} else {
						this.shortcutActions[shortcut] = action;
					}
				}
				return true;
			}
			return false;
		});
	}

	public activate(manager: ActionManager<any>) {
		this._activeManager = manager;
	}

	public deactivate(manager: ActionManager<any>) {
		if (this._activeManager === manager)
			this._activeManager = null;
	}

	public execute<Args extends any[]>(actionType: ActionType<T, Args>, ...args: Args): boolean {
		if (this._activeManager?.execute(actionType, ...args))
			return true;

		if (!this.actions.includes(actionType))
			return false;

		const action = new actionType(this, ...args);

		action.exec();

		if (actionType.usesHistory)
			this.history.push(action);

		return true;
	}

	public executeShortcut(shortcut: string): boolean {
		if (this._activeManager?.executeShortcut(shortcut))
			return true;

		const action = this.shortcutActions[shortcut];
		
		if (!action)
			return false;

		return this.execute(action);
	}

	public undo() {

	}
}