import type { Graph } from "@graphite/graph";
import { observable } from "@reactive";
import { GraphRenderer } from "./renderer";
import { ActionManager } from "../../actions";
import { Select } from "./actions";

@observable
export class GraphEditor {
	public readonly graph: Graph;
	public readonly renderer: GraphRenderer = new GraphRenderer();
	
	public readonly actions = new ActionManager<GraphEditor>(this, "graph-editor");

	public constructor(graph: Graph) {
		this.graph = graph;
	}

	public initialize(canvas: HTMLCanvasElement) {
		this.renderer.initialize(canvas);
	}

	public dispose() {
		this.renderer.dispose();
	}

	public readonly onCanvasDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
		switch (e.button) {
			case 0:
				this.actions.execute(Select);
				break;
		}
	}
}