import type { Graph } from "@graphite/graph";
import type { App } from "../app";
import { GraphEditorWindow } from "@editor/graph/editor-window";

export class Editor {
	public readonly app: App;

	public constructor(app: App) {
		this.app = app;
	}

	public openGraph(graph: Graph) {
		this.app.windowManager.open(GraphEditorWindow, { title: graph.name, graph, docked: true });
	}
}