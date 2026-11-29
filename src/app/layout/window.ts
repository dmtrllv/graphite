import type { App } from "../app";
import { computed, observable } from "@reactive";
import { clamp } from "@utils";
import type React from "react";

export type WindowBounds = {
	minWidth: number;
	maxWidth: number;
	minHeight: number;
	maxHeight: number;
	x: number;
	y: number;
	width: number;
	height: number;
};

export type WindowOpenOptions<P extends object = {}> = Partial<WindowBounds> & P & {
	title?: string;
	docked?: boolean;
	locked?: boolean;
};

export type Vec2 = [number, number];

@observable
export abstract class Window<P extends object = {}> {
	public static readonly Content = <P extends object = {}>({ window }: { window: Window<P> }) => window.render(window.props);

	private static _idCounter = 0;

	public readonly id: number = Window._idCounter++;
	protected readonly app: App;
	protected readonly props: P;

	public readonly isSingleInstance: boolean = true;

	@observable
	public accessor title: string = this.constructor.name;

	@computed
	public get canLock() {
		return true;
	}

	@observable
	private accessor _locked: boolean = false;

	@computed
	public get locked() {
		return this._locked;
	}

	public set locked(locked: boolean) {
		if (this.canLock)
			this._locked = locked;
	}

	@observable
	protected accessor isClosable: boolean = true;

	@computed
	public get canClose(): boolean {
		return this.isClosable;
	}

	@observable
	protected accessor isDockable: boolean = true;

	@computed
	public get canDock() {
		return this.locked ? false : this.isDockable;
	}

	@observable
	protected accessor isUndockable: boolean = true;

	@computed
	public get canUndock() {
		return this.locked ? false : this.isUndockable;
	}

	@observable
	private accessor _state: WindowState = "docked";

	@computed
	public get state() {
		return this._state;
	}

	public setWindowState(state: WindowState): boolean {
		if (this.locked)
			return false;

		if (state === "docked") {
			if (!this.isDockable)
				return false;
		} else if (!this.isUndockable) {
			return false;
		}

		this._state = state;
		return true;
	}

	@observable
	protected accessor _bounds: WindowBounds;

	@computed
	public get bounds(): WindowBounds {
		return this._bounds;
	}

	public set bounds(newBounds: Partial<WindowBounds>) {
		const { x, y, width, height, minWidth, maxWidth, minHeight, maxHeight } = { ...this._bounds, ...newBounds };
		this._bounds = {
			x, y,
			width: clamp(width, minWidth, maxWidth),
			height: clamp(height, minHeight, maxHeight),
			minWidth, maxWidth, minHeight, maxHeight
		};
	}

	public constructor(app: App, { docked, locked, title, x, y, width, height, minHeight, minWidth, maxHeight, maxWidth, ...props }: WindowOpenOptions<P>) {
		this.app = app;

		if (title !== undefined)
			this.title = title;

		if (locked)
			this._locked = locked;

		this.props = props as P;

		this._state = docked ? "docked" : "floating";

		this._bounds = {
			minWidth: minWidth ?? 480,
			minHeight: minHeight ?? 320,
			maxWidth: maxWidth ?? Infinity,
			maxHeight: maxHeight ?? Infinity,
			x: x ?? 80,
			y: y ?? 80,
			width: width ?? 480,
			height: height ?? 320
		};
	}

	public close(force: boolean = false) {
		this.app.windowManager.close(this, force);
	}

	public matches({ title }: WindowOpenOptions<P>): boolean {
		if (!this.isSingleInstance)
			return false;

		if (title !== this.title)
			return false;

		return true;
	}

	protected abstract render(props: P): React.ReactNode;
}

export type WindowState = "docked" | "floating";