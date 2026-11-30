import { Query, type EntityIter, type QueryType } from "./query";
import type { Res } from "./resource";

type CreateSystemArgs<T extends readonly SystemArg[]> = [...T, system: SystemRunner<T>];

export interface SystemType<T extends readonly SystemArg[]> {
	new(args: T): System<T>;

	readonly args: T;
}

export abstract class System<T extends readonly SystemArg[]> {
	public static readonly create = <T extends readonly SystemArg[]>(...args: CreateSystemArgs<T>): SystemType<T> => {
		const system = args.pop();

		return class extends System<T> {
			public static readonly args: T = args as any;

			public run() {

			}
		} as any;
	}

	public readonly queries: Query<any>[];

	private constructor(args: T) {
		this.queries = args.filter(arg => arg instanceof Query);
	}
	
	public abstract run(): void;
}

export type ResolvedArgs<T extends readonly SystemArg[]> = {
	[K in keyof T]:
	T[K] extends QueryType<infer U> ? EntityIter<U> :
	T[K] extends Res<infer U> ? U : never;
};

export type SystemRunner<T extends readonly SystemArg[]> = (...args: ResolvedArgs<T>) => void;

type SystemArg = QueryType<any> | Res<any>;

export const isQueryType = (obj: SystemArg): obj is QueryType<any> => "components" in obj;
