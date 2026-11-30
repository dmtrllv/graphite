import { assert, EventEmitter, type RequiredKeys } from "@graphite/utils";
import type { Graph, GraphIOTypes } from "./graph";
import type { GraphManager } from "./manager";
import { InputPort, OutputPort } from "./port";
import type { Type } from "./types";

const NODE_CATEGORY = Symbol("NODE_CATEGORY");
const TYPE_ID = Symbol("TYPE_ID");

export type NodeCategory<T extends string = string> = T & {
	readonly [NODE_CATEGORY]: T;
};

export abstract class Node<State extends {} = {}> extends EventEmitter<NodeEvents> {
	private static readonly categoryRegistry = new Map<string, NodeCategory>();
	private static readonly typeRegistry = new Map<string, NodeType<any, any>>();

	public static get types(): ReadonlyMap<NodeCategory, ReadonlyMap<string, NodeType<any, any>>> {
		const map = new Map<NodeCategory, Map<string, NodeType<any, any>>>();
		for (const type of this.typeRegistry.values()) {
			const category = this.categoryRegistry.get((type as any).category);
			if (!category)
				continue;
			if (!map.has(category))
				map.set(category, new Map());
			map.get(category)!.set((type as any).displayName, type);
		}
		return map;
	}

	public static createCategory = <T extends string>(name: T): NodeCategory<T> => {
		if (!this.categoryRegistry.has(name))
			this.categoryRegistry.set(name, Object.assign(name, { [NODE_CATEGORY]: name }));
		return this.categoryRegistry.get(name)! as NodeCategory<T>;
	};

	public static readonly register = <T extends typeof Node<any>>(typeId: string, category: NodeCategory, displayName: string) => (target: T, _ctx: ClassDecoratorContext) => {
		assert(typeId.length > 0, "Node type ID cannot be empty!");
		assert(!this.typeRegistry.has(typeId), `Duplicate node type ID "${typeId}"!`);
		const categoryName = category.toString();
		this.categoryRegistry.set(categoryName, category);
		Object.assign(target, { [TYPE_ID]: typeId, category: categoryName, displayName });

		for (const registered of this.typeRegistry.values())
			assert((registered as any).category !== categoryName || (registered as any).displayName !== displayName, `Duplicate node display name "${categoryName}.${displayName}"!`);

		this.typeRegistry.set(typeId, target as any);
	};

	public static get typeId(): string {
		return assert.notNull(TYPE_ID in this ? this[TYPE_ID] as string : undefined, `Node type "${this.name}" is not registered!`);
	}

	public static readonly resolveType = (typeId: string): NodeType<any, any> | null => {
		return this.typeRegistry.get(typeId) ?? null;
	};

	protected static deserializer: NodeDeserializer<any> = (_, state) => state;

	public static readonly deserialize = <T extends NodeType<any, any>>(type: T, manager: GraphManager, data: ReturnType<InstanceType<T>["toJSON"]>["state"]): NodeConstructorState<InstanceType<T>> => (type as any).deserializer(manager, data);

	public readonly id: number;
	public readonly state: State;
	private _position: NodePosition;
	public readonly getRevision = () => this.emitCount;
	protected readonly manager: GraphManager;
	public readonly graph: Graph;

	public get position(): NodePosition { return [...this._position]; }

	public set position(position: NodePosition) {
		if (this._position[0] === position[0] && this._position[1] === position[1])
			return;
		this._position = [...position];
		this.emit("position-changed", { node: this, position: this.position });
	}

	public get type(): string {
		return (this.constructor as typeof Node).typeId;
	}

	public get category(): NodeCategory {
		const category = (this.constructor as any).category;
		return assert.notNull(Node.categoryRegistry.get(category), `Unknown category "${category}" for node "${this.type}"!`);
	}

	public get name(): string {
		return (this.constructor as any).displayName;
	}

	public get inputTypes(): GraphIOTypes { return {}; }
	public get outputTypes(): GraphIOTypes { return {}; }
	public get defaultState(): Partial<State> { return {}; }

	public readonly outputPorts = new Proxy({}, {
		get: (_, p) => new OutputPort(this.manager, this, p.toString()),
		set: () => false,
		ownKeys: () => Array.from(Object.keys(this.outputTypes)),
		getOwnPropertyDescriptor: (_, key) => ({ enumerable: true, configurable: true, value: this.outputPorts[key.toString()] })
	}) as NodeOutputPorts<this>;

	public readonly inputPorts = new Proxy({}, {
		get: (_, p) => new InputPort(this.manager, this, p.toString()),
		set: () => false,
		ownKeys: () => Array.from(Object.keys(this.inputTypes)),
		getOwnPropertyDescriptor: (_, key) => ({ enumerable: true, configurable: true, value: this.inputPorts[key.toString()] })
	}) as NodeInputPorts<this>;

	public getInputPort(name: string): InputPort<any, any, any>;
	public getInputPort<T extends Type>(name: string, type: T): InputPort<any, any, T>;
	public getInputPort<T extends Type>(name: string, type?: T): InputPort<any, any, any> {
		if (!(name in this.inputTypes))
			throw new Error(`${this.type} has no input port "${name}"!`);
		const actual = this.inputTypes[name]!;
		if (type)
			assert(actual.id === type.id, `${this.type} input port "${name}" is not a ${type.name}!`);
		return this.inputPorts[name] as any;
	}

	public getOutputPort(name: string): OutputPort<any, any, any>;
	public getOutputPort<T extends Type>(name: string, type: T): OutputPort<any, any, T>;
	public getOutputPort<T extends Type>(name: string, type?: T): OutputPort<any, any, any> {
		if (!(name in this.outputTypes))
			throw new Error(`${this.type} has no output port "${name}"!`);
		const actual = this.outputTypes[name]!;
		if (type)
			assert(actual.id === type.id, `${this.type} output port "${name}" is not a ${type.name}!`);
		return this.outputPorts[name] as any;
	}

	public constructor(id: number, manager: GraphManager, graph: Graph, state: State, [x, y]: NodePosition = [0, 0]) {
		super();
		this.id = id;
		this.graph = graph;
		this.manager = manager;
		this.state = { ...this.defaultState, ...state };
		this._position = [x, y];
	}

	public remove() {
		if (this.graph.removeNode(this))
			this.emit("removed", { node: this });
	}

	public toJSON(): SerializedNode {
		return {
			id: this.id,
			type: this.type,
			state: this.state,
			position: this.position,
		};
	}

	public update(state: Partial<State>) {
		Object.assign(this.state, state);
		this.emit("state-changed", { node: this, state: this.state });
	}
}

export type NodePosition = [number, number];

export type NodeDeserializer<T extends Node> = (manager: GraphManager, state: ReturnType<T["toJSON"]>["state"]) => T["state"];

export type SerializedNode = {
	readonly id: number;
	readonly type: string;
	readonly state: object;
	readonly position: NodePosition;
};

export type NodeInputTypes<T extends Node> = T["inputTypes"];
export type NodeInputKeys<T extends Node> = keyof NodeInputTypes<T>;
export type InferNodeInputType<T extends Node, K extends NodeInputKeys<T>> = NodeInputTypes<T>[K];

export type NodeOutputTypes<T extends Node> = T["outputTypes"];
export type NodeOutputKeys<T extends Node> = keyof NodeOutputTypes<T>;
export type InferNodeOutputType<T extends Node, K extends NodeOutputKeys<T>> = NodeOutputTypes<T>[K];

export type NodeInputPorts<T extends Node> = {
	[K in NodeInputKeys<T>]: InputPort<T, K, T["inputTypes"][K]>;
};

export type NodeOutputPorts<T extends Node> = {
	[K in NodeOutputKeys<T>]: OutputPort<T, K, T["outputTypes"][K]>;
};

export type NodeConstructorState<T extends Node<any>> =
	& Partial<Pick<T["defaultState"], RequiredKeys<T["defaultState"]>>>
	& Pick<T["state"], Exclude<keyof T["state"], RequiredKeys<T["defaultState"]>>>;

export type NodeType<T extends Node<S>, S extends {}> = {
	new(id: number, manager: GraphManager, graph: Graph, state: any, position: NodePosition): T;
	readonly typeId: string;
};

export type NodeEvents = {
	"state-changed": { node: Node, state: object };
	"position-changed": { node: Node, position: Readonly<NodePosition> };
	"removed": { node: Node };
};
