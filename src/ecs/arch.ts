import { Component } from "./component";
import { Entity } from "./entity";
import { Query } from "./query";
import type { System, SystemType } from "./system";
import type { BufferType, JSType } from "./type";

export class Arch {
	public readonly arches: ArchManager;
	public readonly bitmask: number;
	public readonly components: Component[];

	private readonly buffer: ArrayBuffer;
	private readonly freeList: number[] = [];
	private topPtr: number = 0;
	private readonly itemSize: number;
	private readonly itemCount: number = 1024;

	public constructor(arches: ArchManager, bitmask: number, components: Component[]) {
		this.arches = arches;
		this.bitmask = bitmask;
		this.components = components;
		this.itemSize = components.reduce((a, b) => a + b.type.bytes, 0);
		this.buffer = new ArrayBuffer(this.itemSize * this.itemCount);
	}

	public compact() {

	}

	public alloc(): number {
		return this.topPtr++;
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

	public *entities(): Generator<DataView> {
		for (let i = 0; i < this.topPtr; i++) {
			const offset = i * this.itemSize;
			yield new DataView(this.buffer, offset, this.itemSize);
		}
	}
}

export class ArchManager {
	private readonly arches = new Map<number, Arch>();

	private readonly systems: Map<SystemType<any>, System>;

	public readonly root: Arch;

	public constructor(systems: Map<SystemType<any>, System>) {
		this.systems = systems;
		this.root = this.getArchFromComponents([]);
	}

	public filter(bitmask: number): Arch[] {
		return Array.from(this.arches.values().filter(arch => (arch.bitmask & bitmask) === bitmask));
	}

	public getArchFromComponents(components: Component[]) {
		const bitmask = Component.getBitmask(components);
		if (!this.arches.has(bitmask)) {
			const arch = new Arch(this, bitmask, components);
			this.arches.set(bitmask, arch);
			this.systems.values().forEach(system => system.args.forEach(q => q instanceof Query && q.onArchAdded(arch)));
		}
		return this.arches.get(bitmask)!;
	}
}