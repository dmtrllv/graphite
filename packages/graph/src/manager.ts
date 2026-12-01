import { Allocator, assert } from "@graphite/utils";
import { Edge } from "./edge";
import { getGraphType, Graph, type GraphIOTypes, type GraphState, type GraphType, type SerializedGraph } from "./graph";
import { Node, type NodeInputKeys, type NodeInputTypes, type NodeOutputKeys, type NodeOutputTypes, type NodePosition, type NodeType } from "./node";
import { GraphNode, GraphOutputNode } from "./graph-nodes";
import { InputPort, OutputPort } from "./port";
import type { Type } from "./types";

export type GraphManagerOptions = {
	isTypeCompatible?: (output: Type, input: Type) => boolean;
};

export class GraphManager {
	private readonly graphs = new Allocator(Graph);
	private readonly nodes = new Map<Graph, Allocator<Node>>();
	private readonly edges = new Map<Graph, Allocator<Edge>>();
	private readonly isTypeCompatible: (output: Type, input: Type) => boolean;

	public constructor({ isTypeCompatible = (output, input) => output.id === input.id }: GraphManagerOptions = {}) {
		this.isTypeCompatible = isTypeCompatible;
	}

	private assertOwnsGraph(graph: Graph) {
		assert(this.graphs.includes(graph), `Graph ${graph.id} does not belong to this manager!`);
	}

	private assertOwnsNode(node: Node) {
		this.assertOwnsGraph(node.graph);
		assert(this.nodes.get(node.graph)?.get(node.id) === node, `Node ${node.id} does not belong to this manager!`);
	}

	private allocGraph<T extends Graph<I, O, S>, I extends GraphIOTypes, O extends GraphIOTypes, S extends {} = any>(type: GraphType<T, I, O, S>, state: GraphState<S>): T {
		const graph = this.graphs.alloc(type, this, state);
		const nodes = new Allocator(Node);
		this.nodes.set(graph, nodes);
		this.edges.set(graph, new Allocator(Edge));
		nodes.alloc(GraphOutputNode, this, graph, { graph }, [0, 0] as NodePosition);
		return graph;
	}

	public addGraph<T extends Graph<I, O, S>, I extends GraphIOTypes, O extends GraphIOTypes, S extends {} = any>(type: GraphType<T, I, O, S>, state: GraphState<S>): T {
		return this.allocGraph(type, state);
	}

	public getGraphOutputNode<T extends Graph>(graph: T): GraphOutputNode<T> {
		this.assertOwnsGraph(graph);
		return assert.notNull(this.nodes.get(graph)?.get(0), `Graph ${graph.id} has no output node!`) as any;
	}

	public addNode<T extends Node<S>, S extends {}>(graph: Graph, type: NodeType<T, any>, state: S, position?: NodePosition): T {
		this.assertOwnsGraph(graph);
		return assert.notNull(this.nodes.get(graph)).alloc(type as any, this, graph, state, position);
	}

	public removeNode(node: Node): boolean {
		this.assertOwnsNode(node);
		const nodes = assert.notNull(this.nodes.get(node.graph));
		const edges = assert.notNull(this.edges.get(node.graph));

		if (node instanceof GraphOutputNode)
			throw new Error("Cannot remove the graph output node!");

		for (const edge of edges.all()) {
			if (edge.source.node === node || edge.target.node === node)
				this.disconnect(edge);
		}

		node.dispose();
		return nodes.free(node.id);
	}

	public connect<T extends Type>(outputPort: OutputPort<any, any, T>, inputPort: InputPort<any, any, T>): Edge<T> {
		const source = outputPort.node;
		const target = inputPort.node;

		this.assertOwnsNode(source);
		this.assertOwnsNode(target);
		assert(source.graph === target.graph, "Cannot connect nodes from different graphs!");
		assert(outputPort.manager === this && inputPort.manager === this, "Ports belong to another graph manager!");
		assert(outputPort.key in source.outputTypes, `Invalid output port "${outputPort.key.toString()}"!`);
		assert(inputPort.key in target.inputTypes, `Invalid input port "${inputPort.key.toString()}"!`);
		assert(this.isTypeCompatible(outputPort.type, inputPort.type), `Incompatible port types: ${outputPort.type.name} -> ${inputPort.type.name}!`);
		assert(!inputPort.edge, `Input port "${inputPort}" is already connected!`);

		const edges = assert.notNull(this.edges.get(source.graph));
		return edges.alloc(Edge, this, outputPort, inputPort) as Edge<T>;
	}

	public disconnect(edge: Edge) {
		this.assertOwnsNode(edge.source.node);
		assert(edge.source.node.graph === edge.target.node.graph, "Edge connects nodes from different graphs!");
		const edges = assert.notNull(this.edges.get(edge.source.node.graph));
		assert(edges.get(edge.id) === edge, `Edge ${edge.id} does not belong to this graph!`);
		edges.free(edge.id);
	}

	public getNodeInputEdge<T extends Node<{}>, K extends NodeInputKeys<T>>(node: T, key: K): Edge<NodeInputTypes<T>[K]> | null {
		this.assertOwnsNode(node);
		return this.edges.get(node.graph)?.all().find(e => e.target.node === node && e.target.key === key) as Edge<NodeInputTypes<T>[K]> || null;
	}

	public getNodeOutputEdges<T extends Node<{}>, K extends NodeOutputKeys<T>>(node: T, key: K): Edge<NodeOutputTypes<T>[K]>[] {
		this.assertOwnsNode(node);
		return this.edges.get(node.graph)?.all().filter(e => e.source.node === node && e.source.key === key) as Edge<NodeOutputTypes<T>[K]>[] || [];
	}

	private hasGraphReference(from: Graph, target: Graph, visited = new Set<Graph>()): boolean {
		if (from === target)
			return true;
		if (visited.has(from))
			return false;
		visited.add(from);

		for (const node of this.getNodes(from))
			if (node instanceof GraphNode && this.hasGraphReference(node.state.graph, target, visited))
				return true;
		return false;
	}

	public assertCanReferenceGraph(parent: Graph, child: Graph) {
		this.assertOwnsGraph(parent);
		this.assertOwnsGraph(child);
		assert(parent !== child, "A graph cannot reference itself!");
		assert(!this.hasGraphReference(child, parent), "Recursive graph references are not allowed!");
	}

	public removeGraph(graph: Graph) {
		this.assertOwnsGraph(graph);

		for (const candidate of this.graphs.all()) {
			if (candidate === graph)
				continue;
			for (const node of this.getNodes(candidate))
				if (node instanceof GraphNode && node.state.graph === graph)
					throw new Error(`Cannot remove graph ${graph.id}: it is referenced by graph ${candidate.id}!`);
		}

		for (const node of this.getNodes(graph))
			node.dispose();
		for (const edge of this.getEdges(graph))
			this.disconnect(edge);

		this.edges.delete(graph);
		this.nodes.delete(graph);
		graph.dispose();
		this.graphs.free(graph.id);
	}

	public getNodes(graph: Graph): Node[] {
		this.assertOwnsGraph(graph);
		return this.nodes.get(graph)?.all() ?? [];
	}

	public getEdges(graph: Graph): Edge[] {
		this.assertOwnsGraph(graph);
		return this.edges.get(graph)?.all() ?? [];
	}

	public getGraphs(): Graph[] {
		return this.graphs.all();
	}

	public getGraph(id: number): Graph {
		return assert.notNull(this.graphs.get(id), `Graph ${id} does not exist!`);
	}

	public deserializeGraphs(serializedGraphs: SerializedGraph[]): void {
		assert(this.graphs.all().length === 0, "Graphs can only be deserialized into an empty GraphManager!");

		const graphIds = new Set<number>();
		for (const serialized of serializedGraphs) {
			assert(!graphIds.has(serialized.id), `Duplicate graph ID ${serialized.id}!`);
			graphIds.add(serialized.id);

			const type = getGraphType(serialized.type);
			const state = type.deserialize(serialized.state);
			const graph = this.graphs.allocAt(serialized.id, type, this, state);
			this.nodes.set(graph, new Allocator(Node));
			this.edges.set(graph, new Allocator(Edge));
		}

		for (const serialized of serializedGraphs) {
			const graph = this.getGraph(serialized.id);
			const nodes = assert.notNull(this.nodes.get(graph));

			for (const data of serialized.nodes) {
				const type = assert.notNull(Node.resolveType(data.type), `Could not resolve node type "${data.type}"!`);
				const state = Node.deserialize(type, this, data.state);
				nodes.allocAt(data.id, type, this, graph, state, data.position);
			}
		}

		for (const serialized of serializedGraphs) {
			const graph = this.getGraph(serialized.id);
			
			assert(this.getNodes(graph).filter(node => node instanceof GraphOutputNode).length === 1, `Graph ${graph.id} must have exactly one output node!`);
			assert(this.getNodes(graph).some(node => node instanceof GraphOutputNode && node.id === 0), `Graph ${graph.id} must have its output node at ID 0!`);
			
			for (const node of this.getNodes(graph))
				if (node instanceof GraphNode)
					this.assertCanReferenceGraph(graph, node.state.graph);
		}

		for (const serialized of serializedGraphs) {
			const graph = this.getGraph(serialized.id);
			const nodes = assert.notNull(this.nodes.get(graph));
			//const edges = assert.notNull(this.edges.get(graph));

			for (const data of serialized.edges) {
				const source = assert.notNull(nodes.get(data.source), `Missing source node ${data.source} in graph ${graph.id}!`);
				const target = assert.notNull(nodes.get(data.target), `Missing target node ${data.target} in graph ${graph.id}!`);
				const output = new OutputPort(this, source, data.output);
				const input = new InputPort(this, target, data.input);
				this.connect(output, input);
			}
		}
	}

	public toJSON(): SerializedGraph[] {
		return this.graphs.all().map(graph => graph.toJSON());
	}
}
