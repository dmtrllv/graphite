import { Component, type ComponentBufferView } from "./component";
import { Entity } from "./entity";
import { Query } from "./query";
import type { System, SystemType } from "./system";
import type { BufferType, JSType } from "./type";

const BUFFER_SIZE = 4096 * 1024;

export class Arch {
	public readonly arches: ArchManager;
	public readonly bitmask: number;
	public readonly components: Component[];

	public readonly buffers: ArrayBuffer[] = [];

	private readonly freeList: number[] = [];
	private topPtr: number = 0;
	private readonly itemSize: number;
	private readonly itemCount: number;
	private readonly offsets: Record<number, number> = {};
	private readonly views: Record<number, ComponentBufferView> = {};

	public constructor(arches: ArchManager, bitmask: number, components: Component[]) {
		this.arches = arches;
		this.bitmask = bitmask;
		this.components = components;
		this.itemSize = components.reduce((a, b) => a + b.type.bytes, 0);
		this.itemCount = Math.max(1, Math.floor(BUFFER_SIZE / this.itemSize));

		let offset = 0;

		for (const component of this.components) {
			this.offsets[component.bitmask] = offset;
			this.views[component.bitmask] = component.createBufferView(offset);
			offset += component.type.bytes;
		}

		this.addBuffer();
	}

	private addBuffer() {
		this.buffers.push(new ArrayBuffer(this.itemSize * this.itemCount));
	}

	public compact() {
		let target = 0;
		let source = this.topPtr - 1;

		const free = new Set(this.freeList);

		while (target < source) {
			while (target < source && !free.has(target))
				target++;

			while (target < source && free.has(source))
				source--;

			if (target >= source)
				break;

			const targetBuffer = this.buffers[Math.floor(target / this.itemCount)]!;
			const sourceBuffer = this.buffers[Math.floor(source / this.itemCount)]!;

			const targetOffset = (target % this.itemCount) * this.itemSize;
			const sourceOffset = (source % this.itemCount) * this.itemSize;

			new Uint8Array(targetBuffer, targetOffset, this.itemSize).set(
				new Uint8Array(sourceBuffer, sourceOffset, this.itemSize)
			);

			target++;
			source--;
		}

		this.topPtr -= this.freeList.length;
		this.freeList.length = 0;

		const bufferCount = Math.max(1, Math.ceil(this.topPtr / this.itemCount));
		this.buffers.length = bufferCount;
	}

	public alloc(): number {
		if (this.freeList.length > 0)
			return this.freeList.pop()!;

		if (this.topPtr % this.itemCount === 0 && this.topPtr !== 0)
			this.addBuffer();

		return this.topPtr++;
	}

	public free(entity: number) {
		this.freeList.push(entity);
	}

	public addComponent<T extends BufferType>(entity: Entity, type: Component<T>, data: JSType<T>) {
		if ((this.bitmask & type.bitmask) === type.bitmask)
			return;

		const oldId = entity.id;
		const arch = this.arches.getArchFromComponents([...this.components, type]);
		const id = arch.alloc();

		const sourceBuffer = this.buffers[Math.floor(oldId / this.itemCount)]!;
		const targetBuffer = arch.buffers[Math.floor(id / arch.itemCount)]!;

		const sourceOffset = (oldId % this.itemCount) * this.itemSize;
		const targetOffset = (id % arch.itemCount) * arch.itemSize;

		const source = new Uint8Array(sourceBuffer, sourceOffset, this.itemSize);
		const target = new Uint8Array(targetBuffer, targetOffset, arch.itemSize);

		for (const component of this.components) {
			const sourceOffset = this.offsets[component.bitmask]!;
			const targetOffset = arch.offsets[component.bitmask]!;
			target.set(source.subarray(sourceOffset, sourceOffset + component.type.bytes), targetOffset);
		}

		arch.views[type.bitmask]!.write(
			new DataView(targetBuffer, targetOffset, arch.itemSize),
			data
		);

		this.free(oldId);
		return Object.assign(entity, { id, arch });
	}

	public forEach(callback: (view: DataView, offset: number) => void) {
		for (let i = 0; i < this.buffers.length; i++) {
			const view = new DataView(this.buffers[i]!);
			const count = Math.min(this.itemCount, this.topPtr - i * this.itemCount);

			for (let j = 0; j < count; j++)
				callback(view, j * this.itemSize);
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
		return Array.from(this.arches.values()).filter(arch => (arch.bitmask & bitmask) === bitmask);
	}

	public getArchFromComponents(components: Component[]) {
		const bitmask = Component.getBitmask(components);
		if (!this.arches.has(bitmask)) {
			const arch = new Arch(this, bitmask, components);
			this.arches.set(bitmask, arch);
			this.systems.values().forEach(system => system.args.forEach((q: any) => q instanceof Query && q.onArchAdded(arch)));
		}
		return this.arches.get(bitmask)!;
	}
}