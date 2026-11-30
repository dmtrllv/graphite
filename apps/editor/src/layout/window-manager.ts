import { observable } from "@graphite/reactive";
import { Layout, LayoutPanel } from "./layout";
import { Window, type WindowBounds, type WindowOpenOptions } from "./window";
import type { App } from "../app";
import { ConfirmWindow, type ConfirmProps } from "./confirm-window";

export type DockPosition = "center" | "left" | "right" | "top" | "bottom";

export type DropTarget = null | {
	panelId: number;
	position: DockPosition | "float"
};

export type WindowOptions = {
	float?: boolean | undefined;
};

type LayoutPlacement = {
	layout: Layout;
	parent: Layout;
	index: number;
	direction: Layout["direction"];
	size: number;
	children: {
		child: Layout | LayoutPanel;
		size: number;
	}[];
};

export type WindowPlacement = { state: "floating"; bounds: WindowBounds } | {
	state: "docked";
	panel: LayoutPanel;
	path: LayoutPlacement[];
	tabIndex: number;
	activeWindow: Window<any> | undefined;
	panelSize: number;
};

export type ConfirmOptions = Omit<ConfirmProps, "onResponse" | "message">;

@observable
export class WindowManager {
	public readonly app: App;

	@observable
	public accessor windows: Window<any>[] = [];

	@observable
	public accessor floatingWindows: Window<any>[] = [];

	@observable
	private accessor _activeWindow: Window<any> | null = null;

	public get activeWindow() {
		return this._activeWindow;
	}

	public constructor(app: App) {
		this.app = app;
	}

	public confirm(message: string, options: ConfirmOptions = {}) {
		return new Promise<boolean>(res => {
			this.open(ConfirmWindow, {
				...options,
				message,
				onResponse: res
			});
		});
	}

	public open<P extends object, Args extends any[]>(type: new (app: App, options: WindowOpenOptions<P>, ...args: Args) => Window<P>, options: WindowOpenOptions<P>, ...args: Args) {
		const found = this.windows.find(window => window instanceof type && window.matches(options));

		if (found) {
			if (found.isSingleInstance) {
				const { docked, height, x, y, width, minHeight, maxHeight, minWidth, maxWidth, locked, title, ...props } = options;
				found.setProps(props);
			}
			this.activateWindow(found);
			return found as Window<P>;
		}

		const window = new type(this.app, options, ...args);
		this.windows = [...this.windows, window];

		if (options.docked && window.canDock)
			this.dockToRoot(window);
		else if (!options.docked && window.canUndock)
			this.undock(window);
		else
			throw new Error(`Window cannot dock or float!`);

		this.activateWindow(window);
		return window;
	}

	public close(window: Window<any>, force: boolean = false): void {
		if (!force && !window.canClose)
			return;

		if (!this.windows.includes(window))
			return;

		this.detach(window);
		this.windows = this.windows.filter(item => item !== window);
	}

	public activate(panel: LayoutPanel, window: Window<any>): void {
		panel.activate(window);
		this.activateWindow(window);
	}

	public getPanel(id: number): LayoutPanel | null {
		const find = (layout: Layout): LayoutPanel | null => {
			for (const child of layout.children) {
				if (child instanceof LayoutPanel && child.id === id)
					return child;

				if (child instanceof Layout) {
					const result = find(child);

					if (result)
						return result;
				}
			}

			return null;
		};

		return find(this.app.layout);
	}

	public dock(window: Window<any>, target: LayoutPanel, position: DockPosition): void {
		if (!window.canDock)
			return;

		const source = this.findPanel(window);

		if (source === target && position === "center") {
			this.activateWindow(window);
			return;
		}

		if (source === target && source.tabs.length === 1)
			return;

		this.detach(window);

		if (position === "center") {
			target.tabs = [...target.tabs, window];
			target.activate(window);
		} else {
			this.split(target, new LayoutPanel(target.parent, [window]), position);
		}

		window.setWindowState("docked");
		this.activateWindow(window);
	}

	public dockToRoot(window: Window<any>): void {
		if (!window.canDock)
			return;

		this.detach(window);
		this.app.layout.children = [...this.app.layout.children, new LayoutPanel(this.app.layout, [window])];
		window.setWindowState("docked");
		this.activateWindow(window);
	}

	public undock(window: Window<any>, bounds: Partial<WindowBounds> | "centered" = "centered"): void {
		if (!window.canUndock)
			return;

		this.detach(window);

		if (bounds === "centered") {
			const x = (globalThis.window?.innerWidth ?? window.bounds.width) / 2 - window.bounds.width / 2;
			const y = (globalThis.window?.innerHeight ?? window.bounds.height) / 2 - window.bounds.height / 2;
			window.bounds = { ...window.bounds, x, y };
		} else {
			window.bounds = { ...window.bounds, ...bounds };
		}

		this.floatingWindows = [...this.floatingWindows, window];
		window.setWindowState("floating");
		this.activateWindow(window);
	}

	private split(target: LayoutPanel, panel: LayoutPanel, position: Exclude<DockPosition, "center">): void {
		const parent = target.parent;
		const index = parent.children.indexOf(target);

		if (index === -1)
			return;

		const split = new Layout(parent);
		split.direction = position === "left" || position === "right" ? "horizontal" : "vertical";
		split.size = target.size;

		target.size = 1;
		panel.size = 1;
		target.parent = split;
		panel.parent = split;

		if (position === "left" || position === "top")
			split.children = [panel, target];
		else
			split.children = [target, panel];

		parent.children = parent.children.map((child, i) => i === index ? split : child);
	}

	private findPanel(window: Window<any>): LayoutPanel | null {
		const find = (layout: Layout): LayoutPanel | null => {
			for (const child of layout.children) {
				if (child instanceof LayoutPanel && child.tabs.includes(window))
					return child;

				if (child instanceof Layout) {
					const result = find(child);

					if (result)
						return result;
				}
			}

			return null;
		};

		return find(this.app.layout);
	}


	private detach(window: Window<any>): void {
		this.floatingWindows = this.floatingWindows.filter(item => item !== window);

		const panel = this.findPanel(window);

		if (!panel)
			return;

		const index = panel.tabs.indexOf(window);

		if (index === -1)
			return;

		const wasActive = panel.activeTab === index;

		panel.tabs = panel.tabs.filter(item => item !== window);

		if (panel.tabs.length === 0) {
			this.removePanel(panel);
			return;
		}

		if (wasActive)
			panel.activeTab = Math.min(index, panel.tabs.length - 1);
		else if (index < panel.activeTab)
			panel.activeTab--;

		if (wasActive || this._activeWindow === window)
			this.activateWindow(panel.tabs[panel.activeTab]!);
	}


	private removePanel(panel: LayoutPanel): void {
		const parent = panel.parent;
		const index = parent.children.indexOf(panel);

		if (index === -1)
			return;

		parent.children = parent.children.filter(child => child !== panel);
		this.normalize(parent);
	}

	private normalize(layout: Layout): void {
		for (const child of [...layout.children]) {
			if (child instanceof Layout)
				this.normalize(child);
		}

		if (layout === this.app.layout || layout.children.length !== 1)
			return;

		const parent = layout.parent;

		if (!parent)
			return;

		const index = parent.children.indexOf(layout);

		if (index === -1)
			return;

		const child = layout.children[0];

		if (!child)
			return;

		child.parent = parent;
		child.size = layout.size;
		parent.children = parent.children.map((item, i) => i === index ? child : item);
		this.normalize(parent);
	}

	public closeAll(force?: boolean): void;
	public closeAll(type: typeof Window<any>, force: boolean): void;
	public closeAll(forceOrType: boolean | typeof Window<any> = Window, force: boolean = false): void {
		if (typeof forceOrType === "function") {
			for (const window of [...this.windows])
				if (window instanceof forceOrType)
					this.close(window, force);
		} else {
			force = forceOrType;
			for (const window of [...this.windows])
				this.close(window, force);
		}
	}

	public activateWindow(window: Window<any>): void {
		this._activeWindow = window;

		const panel = this.findPanel(window);

		if (panel)
			panel.activate(window);

		if (window.windowState === "floating")
			this.floatingWindows = [...this.floatingWindows.filter(item => item !== window), window];

	}
}