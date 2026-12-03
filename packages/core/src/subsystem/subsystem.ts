import { assert } from "@graphite/utils";
import { SubsystemConfig, type SubsystemConfigType } from "./config";
import type { SubsystemContext } from "./context";
import type { ResourceManager, ResourceManagerType } from "../resource";

const REGISTRY = new Map<SubsystemType<any, any>, SubsystemMeta<any>>();

const DEPENDENCIES = Symbol();

export abstract class Subsystem<T extends SubsystemConfig = SubsystemConfig> implements ISubsystem {
	public static readonly register = <T extends SubsystemType<any, any>>(options: SubsystemOptions<InstanceType<T>>) => (type: T, ctx: ClassDecoratorContext) => {
		assert(!REGISTRY.values().find(v => v.id === options.id), `Subsystem with id ${options.id} already exists!`);
		assert(!REGISTRY.has(type), `Subsystem ${options.name} is already registered!`);
		REGISTRY.set(type, {
			...options,
			config: "config" in options ? options.config : SubsystemConfig,
			dependencies: (ctx.metadata[DEPENDENCIES] || {}) as Readonly<SubsystemDependencies>
		});
	};

	public static readonly dependency = <Class extends Subsystem<any>, Target extends Subsystem<any> | ResourceManager>(type: new (...args: any[]) => Target) => (target: undefined, ctx: ClassFieldDecoratorContext<Class, Target>) => {
		if (!ctx.metadata[DEPENDENCIES])
			ctx.metadata[DEPENDENCIES] = {};
		const dependencies = ctx.metadata[DEPENDENCIES] as SubsystemDependencies;
		dependencies[ctx.name] = type;
	};

	public static getById(id: string): SubsystemType<any, any> | undefined {
		return REGISTRY.entries().find(([_, meta]) => meta.id === id)?.[0];
	}

	public static getAll(): Set<SubsystemType<any, any>> {
		return new Set(REGISTRY.keys());
	}

	public static getMeta<T extends Subsystem<any>>(this: SubsystemType<T, any>): SubsystemMeta<T> {
		return assert.notNull(REGISTRY.get(this), `Subsystem ${this.name} is not registered!`) as SubsystemMeta<T>;
	}

	public readonly config: T;

	public get type(): SubsystemType<this, T> {
		return this.constructor as any;
	}

	public constructor(config: T, dependencies: SubsystemDependencies) {
		this.config = config;
		Object.assign(this, dependencies);
	}

	public initialize(_context: SubsystemContext) { }
	public start(): void | Promise<void> { }
	public stop(): void | Promise<void> { }
	public dispose(): void | Promise<void> { }
}

export const dependency = Subsystem.dependency;

export interface ISubsystem {
	initialize(context: SubsystemContext): void;
	start(): void | Promise<void>;
	stop(): void | Promise<void>;
	dispose(): void | Promise<void>;
}

export interface SubsystemType<T extends Subsystem<Config> = Subsystem<any>, Config extends SubsystemConfig = any> {
	new(config: Config, dependencies: SubsystemDependencies): T;
	getAll(): Set<SubsystemType<any, any>>;
	getMeta<T extends Subsystem<any>>(this: SubsystemType<T, any>): SubsystemMeta<T>;
}
export type InferSubsystemConfigType<T extends Subsystem<any>> = T extends Subsystem<infer S> ? SubsystemConfigType<S> : never;

export type SubsystemOptions<T extends Subsystem<any>> = T extends Subsystem<infer C> ? [SubsystemConfig] extends [C] ? {
	readonly id: string;
	readonly name: string;
	readonly config?: SubsystemConfigType<SubsystemConfig>;
} : {
	readonly id: string;
	readonly name: string;
	readonly config: InferSubsystemConfigType<T>;
} : never;

export type SubsystemMeta<T extends Subsystem<any>> = SubsystemOptions<T> & {
	readonly dependencies: Readonly<SubsystemDependencies>;
};

export type SubsystemDependencies = Record<string | symbol, SubsystemType<any, any> | ResourceManagerType<any>>;