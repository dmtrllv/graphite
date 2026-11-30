import { Component } from "./component";
import { Entity } from "./entity";
import type { System, SystemType } from "./system";
import type { BufferType, JSType } from "./type";

export class Arch {
	public readonly arches: ArchManager;
	public readonly bitmask: number;
	public readonly components: readonly Component<any>[];

	public constructor(arches: ArchManager, bitmask: number, components: Component<any>[]) {
		this.arches = arches;
		this.bitmask = bitmask;
		this.components = components;
	}

	public alloc(): number {
		return 0
	}

	public free(entity: number) {

	}

	public addComponent<T extends BufferType>(entity: Entity, type: Component<T>, data: JSType<T>) {
		if ((this.bitmask & type.bitmask) === type.bitmask)
			return;
		const oldId = entity.id;
		const arch = this.arches.getArchFromComponents([...this.components, type]);
		const id = arch.alloc();
		// copy components

		this.free(oldId);
		return Object.assign(entity, { id, arch });
	}


}

export class ArchManager {
	private readonly arches = new Map<number, Arch>();

	private readonly systems: Map<SystemType<any>, System<any>>;

	public readonly root: Arch;

	public constructor(systems: Map<SystemType<any>, System<any>>) {
		this.systems = systems;
		this.root = this.getArchFromComponents([]);
	}

	public filter(bitmask: number): Arch[] {
		return []
	}

	public getArchFromComponents(components: Component<any>[]) {
		const bitmask = Component.getBitmask(components);
		if (!this.arches.has(bitmask)) {
			const arch = new Arch(this, bitmask, components);
			this.arches.set(bitmask, arch);
			this.systems.values().forEach(system => system.queries.forEach(q => q.onArchAdded(arch)));
		}
		return this.arches.get(bitmask)!;
	}
}