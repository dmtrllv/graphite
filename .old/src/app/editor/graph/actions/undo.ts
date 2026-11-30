import { GraphEditor } from "../graph-editor";
import { Action } from "../../../actions";

@Action.register(() => GraphEditor, "undo", { shortcut: ["Ctrl", "z"] })
export class Undo extends Action<GraphEditor> {
	public override exec(): void {
		console.log("undo");
		this.manager.undo();
	}
}