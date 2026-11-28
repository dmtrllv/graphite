import type { App } from "../app";
import { observable } from "@reactive";

export type WindowBounds = {
	x: number;
	y: number;
	width: number;
	height: number;
};

export type WindowType<P extends object = {}> = {
	title: string;
	component: WindowComponent<P>;
	singleInstance?: boolean;
	float?: boolean;
	width?: number;
	height?: number;
	dockable?: boolean;
	isClosable?: boolean | ((app: App) => boolean);
	type: new (app: App, props: WindowType<P>) => Window<P>
};

type WindowCreateOptions = Omit<WindowType<any>, "component" | "type">;

export type WindowProps<P extends object = {}> = {
	readonly window: Window<P>;
	readonly app: App;
};

export type WindowComponent<P extends object = {}> = React.FC<WindowProps & Readonly<P>>;

@observable
export class Window<P extends object = {}> {
	public static create<P extends {}>(this: typeof Window<P>, options: WindowCreateOptions, component: WindowComponent<P>): WindowType<P> {
		return {
			...options,
			component,
			type: this,
		};
	};

	private static _idCounter = 0;

	public readonly id: number = Window._idCounter++;
	public readonly app: App;

	@observable
	public accessor title: string;

	@observable
	public accessor isClosable: boolean;

	public readonly component: WindowComponent<P>;
	public readonly props: P;

	public readonly dockable: boolean;

	@observable
	public accessor state: WindowState = "docked";

	@observable
	public accessor bounds: WindowBounds = {
		x: 80,
		y: 80,
		width: 480,
		height: 320
	};

	public get canClose(): boolean {
		return this.isClosable;
	}

	public constructor(app: App, { dockable = true, isClosable = true, title, component, width = 640, height = 480, ...props }: WindowType<P>) {
		this.app = app;
		this.title = title;
		this.component = component;
		this.dockable = dockable;
		this.isClosable = typeof isClosable === "function" ? isClosable(app) : isClosable;
		this.props = props as P;

		const x = (window?.innerWidth ?? width) / 2 - width / 2;
		const y = (window?.innerHeight ?? height) / 2 - height / 2;

		this.bounds = { width, height, x, y };
	}

	public close(force: boolean = false) {
		this.app.windowManager.close(this, force);
	}

	public matches({ singleInstance, component, type, title }: WindowType<P> & P): unknown {
		if (!singleInstance)
			return false;

		if (component !== this.component)
			return false;

		if (title !== this.title)
			return false;

		if (!(this instanceof type))
			return false;

		return true;
	}
}

export type WindowState = "docked" | "floating";