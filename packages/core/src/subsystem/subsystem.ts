import { assert } from "@graphite/utils";
import { type SubsystemConfig, type SubsystemConfigType } from "./config";
import type { SubsystemContext } from "./context";
import type { ResourceManagerType } from "../resource";

const REGISTRY = new Map<SubsystemType<any, any>, SubsystemMeta<any>>();

export abstract class Subsystem<T extends SubsystemConfig = SubsystemConfig> implements ISubsystem {
	public static readonly register = <T extends SubsystemType<any, any>>(options: SubsystemMeta<InstanceType<T>>) => (type: T) => {
		assert(!REGISTRY.values().find(v => v.id === options.id), `Subsystem with id ${options.id} already exists!`);
		assert(!REGISTRY.has(type), `Subsystem ${options.name} is already registered!`);
		REGISTRY.set(type, options);
	};
	
	public static getById(id: string): SubsystemType<any, any> | undefined {
		return REGISTRY.entries().find(([_, meta]) => meta.id === id)?.[0];
	}

	public static getAll(): Set<SubsystemType<any, any>> {
		return new Set(REGISTRY.keys());
	}

	public static getMeta<T extends Subsystem<any>>(this: SubsystemType<T, any>): SubsystemMeta<T> {
		return assert.notNull(REGISTRY.get(this), `Subsystem ${this.name} is not registered!`);
	}

	public readonly config: T;

	public get type(): SubsystemType<this, T> {
		return this.constructor as any;
	}

	public constructor(config: T) {
		this.config = config;
	}

	public initialize(_context: SubsystemContext) { }
	public start(): void | Promise<void> { }
	public stop(): void | Promise<void> { }
	public dispose(): void | Promise<void> { }
}

export interface ISubsystem {
	initialize(context: SubsystemContext): void;
	start(): void | Promise<void>;
	stop(): void | Promise<void>;
	dispose(): void | Promise<void>;
}

export interface SubsystemType<T extends Subsystem<Config> = Subsystem<any>, Config extends SubsystemConfig = any> {
	new(config: Config): T;
	getAll(): Set<SubsystemType<any, any>>;
	getMeta<T extends Subsystem<any>>(this: SubsystemType<T, any>): SubsystemMeta<T>;
}
export type InferSubsystemConfigType<T extends Subsystem<any>> = T extends Subsystem<infer S> ? SubsystemConfigType<S> : never;

export type SubsystemMeta<T extends Subsystem<any>> = {
	readonly id: string;
	readonly name: string;
	readonly config: InferSubsystemConfigType<T>;
	readonly resources?: readonly ResourceManagerType<any>[];
}