import { assert } from "../utils";
import type { ArchManager } from "./arch";
import { Query, type EntityIter, type QueryType } from "./query";
import type { Res, ResourceType } from "./resource";

type CreateSystemArgs<T extends readonly SystemArg[]> = [...T, system: SystemRunner<T>];

export interface SystemType<T extends readonly SystemArg[]> {
	new(arches: ArchManager, args: T): System<T>;

	readonly args: T;
}

const splitSystemArgs = <T extends readonly SystemArg[]>(args: CreateSystemArgs<T>): [args: T, system: SystemRunner<T>] => {
	const system = assert.isFunction(args.pop());
	return [
		args as any, 
		system
	];
};

export abstract class System<T extends readonly SystemArg[] =  readonly SystemArg[]> {
	public static readonly create = <T extends readonly SystemArg[]>(...args: CreateSystemArgs<T>): SystemType<T> => {
		const [systemArgs, system] = splitSystemArgs(args);
		return class extends System<T> {
			public static readonly args: T = systemArgs;

			public readonly run = system.bind(this);
		} as any;
	}

	public readonly args: ResolvedArgs<any>;

	private constructor(arches: ArchManager, args: T) {
		this.args = args.map(type => isQueryType(type) ? new type(arches, type.components) : type);
	}

	public abstract run(...args: ResolvedArgs<T>): void;
}

export type ResolvedArgs<T extends readonly SystemArg[]> = {
	[K in keyof T]:
	T[K] extends QueryType<infer U> ? EntityIter<U> :
	T[K] extends Res<infer U> ? U : never;
};

export type SystemRunner<T extends readonly SystemArg[]> = (...args: ResolvedArgs<T>) => void;

type SystemArg = QueryType<any> | ResourceType<any>;

export const isQueryType = (obj: SystemArg): obj is QueryType<any> => "components" in obj;
