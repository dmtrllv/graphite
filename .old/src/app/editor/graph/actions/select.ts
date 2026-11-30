import { Action } from "../../../actions";
import { GraphEditor } from "../graph-editor";

@Action.register(() => GraphEditor, "select", { history: true })
export class Select extends Action<GraphEditor> {
	public override exec() {
		console.log("select");
	}

	public override undo(): void {
		console.log("undo select");
	}
}