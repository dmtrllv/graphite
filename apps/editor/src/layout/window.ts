import type { App } from "../app";
import { computed, observable, useObservable } from "@graphite/reactive";
import { clamp } from "@graphite/utils";
import type React from "react";
import { useEffect, useRef } from "react";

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
	public static readonly Content = <P extends object = {}>({ window }: { window: Window<P> }) => {
		useObservable(window, { recursive: true });

		useEffect(() => {
			window.onOpen();
			return () => window.onClose();
		}, [window]);

		const activeRef = useRef<boolean | null>(null);

		useEffect(() => {
			if (activeRef.current !== window.isActive) {
				if(window.isActive) {
					window.onFocus();
				} else {
					window.onBlur();
				}
			}
			activeRef.current = window.isActive;
		}, [window.isActive]);

		return window.render({ ...window._props });
	};

	private static _idCounter = 0;

	public readonly id: number = Window._idCounter++;

	protected readonly app: App;

	@observable
	protected accessor _props: P;

	public get props(): Readonly<P> {
		return this._props;
	}

	public setProps(props: Partial<P>) {
		if (this.onPropsChange(props))
			this._props = { ...this._props, ...props };
	}

	protected onPropsChange(_props: Partial<P>) {
		return true;
	}

	@computed
	public get isActive(): boolean {
		return this.app.windowManager.activeWindow === this;
	}

	public readonly isSingleInstance: boolean = true;

	public abstract accessor title: string;

	protected useTitle(title: string) {
		useEffect(() => {
			if (this.title !== title)
				this.title = title;
		}, [title]);
	}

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
	private accessor _windowState: WindowState = "docked";

	@computed
	public get windowState() {
		return this._windowState;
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

		this._windowState = state;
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
			Object.assign(this, { title });
		

		if (locked)
			this._locked = locked;

		this._props = props as P;

		this._windowState = docked ? "docked" : "floating";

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

	protected onClose() { }
	protected onOpen() { }

	protected onFocus() { }
	protected onBlur() { }

	public close(force: boolean = false) {
		this.app.windowManager.close(this, force);
	}

	public matches(_props: P): boolean {
		if (!this.isSingleInstance)
			return false;
		return true;
	}

	protected abstract render(props: P): React.ReactNode;
}

export type WindowState = "docked" | "floating";
