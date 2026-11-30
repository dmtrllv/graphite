import { computed, observable } from "@graphite/reactive";
import { isActionType, type ActionManager, type ActionType } from "../actions";
import type { Shortcut } from "../actions/shortcut";

@observable
export class Menubar<T> {
	@observable
	public accessor items: MenuItem<T>[];

	public readonly actionManager: ActionManager<T>;

	public constructor(actionManager: ActionManager<T>, items: MenuItem<T>[]) {
		this.items = items;
		this.actionManager = actionManager;
	}
}

@observable
export class MenuItem<T> {
	@observable
	public accessor text: string;

	public accessor action: ActionType<T> | MenuAction<T> | undefined;

	@observable
	private accessor _children: MenuChildren<T>;

	public set children(children: MenuItemChild<T>[]) {
		this._children = children;
	}

	@computed
	public get children(): MenuItemChild<T>[] {
		return this._children;
	}

	@computed
	public get shortcut(): Shortcut | undefined {
		if(isActionType(this.action) && this.action.shortcut)
			return this.action.shortcut;
		return undefined;
	}

	public constructor(text: string, children?: MenuChildren<T>);
	public constructor(text: string, action?: ActionType<T> | MenuAction<T>, children?: MenuChildren<T>);
	public constructor(text: string, actionOrChildren?: ActionType<T> | MenuAction<T> | MenuChildren<T>, children: MenuChildren<T> = []) {
		this.text = text;
		if(typeof actionOrChildren === "function") {
			this.action = actionOrChildren;
			this._children = children;
		} else {
			this.action = undefined;
			this._children = actionOrChildren || [];
		}
	}
}

export type MenuChildren<T> = MenuItemChild<T>[];

export const MenuSeparator = Symbol();

export type MenuSeparator = typeof MenuSeparator;

export type MenuItemChild<T> = MenuItem<T> | MenuSeparator;

export type MenuAction<T> = (item: MenuItem<T>, menubar: Menubar<T>) => void;

export const isMenuAction = (obj: any): obj is MenuAction<any> => obj && !isActionType(obj);