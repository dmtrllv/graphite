import type { Graph } from "@graphite/graph";
import { useMemo, useRef, useSyncExternalStore } from "react";
import { useMouseMove } from "../../ui/hooks";
import { observable, useObservable } from "@reactive";

@observable
export class GraphEditor {
	public readonly graph: Graph;
	public readonly canvas: React.RefObject<HTMLCanvasElement | null>;

	@observable
	public accessor offset: [number, number] = [0, 0];

	@observable
	public accessor scale: number = 1;

	public constructor(graph: Graph, canvas: React.RefObject<HTMLCanvasElement | null>) {
		this.graph = graph;
		this.canvas = canvas;
	}
}

export const useGraphEditor = (graph: Graph) => {
	useSyncExternalStore(graph.subscribe, graph.getRevision);

	const canvas = useRef<HTMLCanvasElement>(null);

	const editor = useObservable(useMemo(() => new GraphEditor(graph, canvas), [graph]));

	const { startMouseMove } = useMouseMove([0, 0], pos => editor.offset = pos, editor.scale, false, 1);

	return {
		startMouseMove,
		editor,
	}
};