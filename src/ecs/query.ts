import type { JSType } from "./type";
import { Component } from "./component";
import type { Arch } from "./arch";

export type ComponentMap = Readonly<Record<string, Component<any>>>;

export interface QueryType<T extends ComponentMap> {
	new(arches: Set<Arch>, components: T): Query<T>;

	readonly components: T;
}

export abstract class Query<T extends ComponentMap> {
	public static readonly create = <const T extends ComponentMap>(components: T): QueryType<T> => class extends Query<T> {
		public static readonly components = components;
	} as any;
	
	public readonly components: T;
	public readonly bitmask: number;
	public readonly arches: Set<Arch>;
	
	private constructor(arches: Set<Arch>, components: T) {
		this.arches = arches;
		this.components = components;
		this.bitmask = Component.getBitmask(Object.values(components));
	}

	public onArchAdded(arch: Arch) {
		if((arch.bitmask & this.bitmask) === this.bitmask)
			this.arches.add(arch);
	}

	[Symbol.iterator]() {
		return {
			next() {
				return {
					value: null,
					done: true
				}
			}
		}
	}
}

export const query = Query.create;

type ResolvedComponent<T> = T extends Component<infer U> ? JSType<U> : never;

export type EntityIter<T extends ComponentMap> = Iterable<{
	readonly [K in keyof T]: ResolvedComponent<T[K]>
}>;
