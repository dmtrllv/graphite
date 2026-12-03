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

	public static readonly dependency = <Class extends Subsystem<any>, Target extends Subsystem<any> | ResourceManager>(type: new (...args: any[]) => Target) => (_: undefined, ctx: ClassFieldDecoratorContext<Class, Target>) => {
		if (!ctx.metadata[DEPENDENCIES])
			ctx.metadata[DEPENDENCIES] = {};
		const dependencies = ctx.metadata[DEPENDENCIES] as SubsystemDependencies;
		dependencies[ctx.name] = type;
		ctx.addInitializer(function(this: any){
			this[ctx.name] = this.constructor[DEPENDENCIES]?.[ctx.name];
		});
	};

	public static create<T extends Subsystem<C>, C extends SubsystemConfig>(this: SubsystemType<T, C>, config: C, dependencies: SubsystemDependencies) {
		Object.assign(this, { [DEPENDENCIES]: dependencies });
		const subsystem = new this(config, dependencies);
		delete (this as any)[DEPENDENCIES];
		return subsystem;
	};

	public static getById(id: string): SubsystemType<any, any> | undefined {
		return REGISTRY.entries().find(([_, meta]) => meta.id === id)?.[0];
	}

	public static getAll(): Set<SubsystemType<any, any>> {
		return new Set(REGISTRY.keys());
	}

	public static getMeta<T extends SubsystemType<any, any>>(this: T): SubsystemMeta<InstanceType<T>> {
		return assert.notNull(REGISTRY.get(this as any), `Subsystem ${this.name} is not registered!`) as SubsystemMeta<InstanceType<T>>;
	}

	public readonly config: T;

	public get type(): SubsystemType<this, T> {
		return this.constructor as any;
	}

	public constructor(config: T, dependencies: SubsystemDependencies) {
		this.config = config;
		(this as any)[DEPENDENCIES] = dependencies;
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

export interface SubsystemType<T extends Subsystem<any>, Config extends SubsystemConfig> {
	new(config: Config, dependencies: SubsystemDependencies): T;
	getAll(): Set<SubsystemType<any, any>>;
	getMeta<T extends Subsystem<any>>(this: SubsystemType<T, any>): SubsystemMeta<T>;
	create(config: Config, dependencies: SubsystemDependencies): T;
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
	readonly config: SubsystemConfigType<any>;
};

export type SubsystemDependencies = Record<string | symbol, SubsystemType<any, any> | ResourceManagerType<any>>;