import type { JSType } from "./type";
import { Component } from "./component";
import type { Arch, ArchManager } from "./arch";
import { EntityView, type EntityViewType } from "./entity-view";

export type ComponentMap = Readonly<Record<string, Component>>;

export interface QueryType<T extends ComponentMap> {
	new(arches: ArchManager, components: T): Query<T>;
	readonly prototype: Query<T>;
	readonly components: T;
}

export abstract class Query<T extends ComponentMap = ComponentMap> {
	public static readonly create = <const T extends ComponentMap>(components: T): QueryType<T> => class extends Query<T> {
		public static readonly components = components;
	} as any;

	public readonly components: T;
	public readonly bitmask: number;
	public readonly arches: Map<Arch, EntityViewType>;

	private constructor(arches: ArchManager, components: T) {
		this.bitmask = Component.getBitmask(Object.values(components));
		this.arches = new Map();
		arches.filter(this.bitmask).forEach(arch => {
			this.arches.set(arch, EntityView.create(arch, components));
		});
		this.components = components;
	}

	public onArchAdded(arch: Arch) {
		if ((arch.bitmask & this.bitmask) === this.bitmask && !this.arches.has(arch)) {
			this.arches.set(arch, EntityView.create(arch, this.components));
		}
	}

	public forEach(callback: (entity: ResolvedEntity<T>) => void) {
		for (const [arch, EntityView] of this.arches) {
			arch.forEach((view, count, itemSize) => {
				const entity = new EntityView(view);

				for (let i = 0; i < count; i++) {
					entity.setOffset(i * itemSize);
					callback(entity as any);
				}
			});
		}
	}
}

export const query = Query.create;

type ResolvedComponent<T> = T extends Component<infer U> ? JSType<U> : never;

type ResolvedEntity<T extends ComponentMap> = { readonly [K in keyof T]: ResolvedComponent<T[K]> };

export type ResolvedQuery<T extends ComponentMap> = {
	readonly forEach: (callback: (entity: ResolvedEntity<T>) => void) => void;
};
