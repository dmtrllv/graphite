import { observable, useObservable } from "@reactive";
import { GraphEditor } from "@editor/graph/editor";
import type { Graph } from "@graphite/graph";
import { Window, type WindowOpenOptions } from "../../layout";
import { mapChildren } from "@utils";
import { NodeView } from "./nodes";
import { createRef } from "react";

import "./styles/editor.scss";

export type GraphEditorProps = {
	graph: Graph;
};

@observable
export class GraphEditorWindow extends Window<GraphEditorProps> {
	public override matches({ graph }: WindowOpenOptions<GraphEditorProps>) {
		return this._props.graph === graph;
	}

	protected override onPropsChange(): boolean {
		return false;
	}

	private readonly editor: GraphEditor = new GraphEditor(this.props.graph);

	private readonly canvas = createRef<HTMLCanvasElement>();

	protected override onOpen(): void {
		if (this.canvas.current)
			this.editor.initialize(this.canvas.current);
	}

	protected override onClose(): void {
		this.editor.dispose();
	}

	protected override onFocus(): void {
		this.app.actions.activate(this.editor.actions);
	}
	
	protected override onBlur(): void {
		this.app.actions.deactivate(this.editor.actions);
	}

	public override render({ graph }: GraphEditorProps): React.ReactNode {
		const renderer = useObservable(this.editor.renderer);

		return (
			<div className="graph-editor">
				<div className="renderer" style={{ scale: renderer.scale }}>
					<canvas ref={this.canvas} onMouseDown={this.editor.onCanvasDown} />
					<div className="nodes" style={{ left: `calc(${renderer.offset[0]}px + 50%)`, top: `calc(${renderer.offset[1]}px + 50%)` }}>
						{mapChildren(graph.nodes, (node) => <NodeView node={node} />)}
					</div>
				</div>
			</div>
		);
	}
}