import type { GraphEditor } from "@editor/graph/graph-editor";
import { observable } from "@reactive";
import { assert } from "@utils";
import { Tool, type ToolType } from "./tool";

@observable
export class ToolManager {
	@observable
	private accessor _activeIndex: number = 0;

	public get activeTool(): Tool {
		return assert.notNull(this.tools[this._activeIndex]);
	}

	private createHandler = (event: string) => (e: React.MouseEvent | React.KeyboardEvent) => {
		const handler = this.activeTool[event as keyof typeof this.activeTool] as any;
		if (handler) {
			e.preventDefault();
			e.stopPropagation();
			handler(e.nativeEvent);
		}
	}

	public readonly handlers = {
		onMouseDown: this.createHandler("onMouseDown"),
		onMouseUp: this.createHandler("onMouseUp"),
		onMouseMove: this.createHandler("onMouseMove"),
		onKeyDown: this.createHandler("onKeyDown"),
		onKeyUp: this.createHandler("onKeyUp"),
	} as const;

	private readonly tools: readonly Tool[];

	public constructor(editor: GraphEditor) {
		this.tools = Tool.getAll().map(type => new type(editor));
	}

	public setActive(type: ToolType<any>) {
		const index = this.tools.findIndex(t => t instanceof type);
		if (index > -1) {
			this._activeIndex = index;
		}
	}
}