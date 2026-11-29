import type { Graph } from "@graphite/graph";
import { mapChildren } from "@utils";
import { NodeView } from "./nodes";
import { Window, type WindowOpenOptions } from "../../layout";
import { observable } from "@reactive";
import { useGraphEditor } from "@editor/graph/editor";
import { useRef } from "react";

import "./styles/editor.scss";

export type GraphEditorProps = {
	graph: Graph;
};

@observable
export class GraphEditorWindow extends Window<GraphEditorProps> {
	public override matches({ graph }: WindowOpenOptions<GraphEditorProps>) {
		return this._props.graph === graph;
	}

	public override render({ graph }: GraphEditorProps): React.ReactNode {
		const { editor, startMouseMove } = useGraphEditor(graph);
		const ref = useRef<any>(null);
		return (
			<div className="graph-editor">
				<div><button onClick={() => ref.current = open(window.location.href, undefined, "popup")}>detatch</button></div>
				<div><button onClick={() => ref.current.close()}>close</button></div>
				<div className="renderer" style={{ scale: editor.scale }} onMouseDown={startMouseMove}>
					<canvas ref={editor.canvas} />
					<div className="nodes" style={{ left: `calc(${editor.offset[0]}px + 50%)`, top: `calc(${editor.offset[1]}px + 50%)` }}>
						{mapChildren(graph.nodes, (node) => <NodeView node={node} />)}
					</div>
				</div>
			</div>
		);
	}
}