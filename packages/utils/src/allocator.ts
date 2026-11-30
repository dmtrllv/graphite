import { assert } from "./assert";

export class Allocator<T extends { readonly id: number }> {
	private readonly items: (T | undefined)[] = [];
	private readonly freeList: number[] = [];
	public readonly type: ObjectConstructor<T>;

	public constructor(type: ObjectConstructor<T>) {
		this.type = type;
	}

	private nextId() {
		if (this.freeList.length > 0)
			return this.freeList.pop()!;
		return this.items.length;
	}

	private assertType<U extends new (id: number, ...args: Args) => T, Args extends any[]>(type: U) {
		assert(type === this.type || type.prototype instanceof this.type, `type ${type.name} does not extend ${this.type.name}!`);
	}

	public alloc<U extends new (id: number, ...args: Args) => T, Args extends any[]>(type: U, ...args: Args): InstanceType<U> {
		this.assertType(type);
		const id = this.nextId();
		const item = new type(id, ...args) as InstanceType<U>;
		this.items[id] = item;
		return item;
	}

	public allocAt<U extends new (id: number, ...args: Args) => T, Args extends any[]>(id: number, type: U, ...args: Args): InstanceType<U> {
		this.assertType(type);
		assert(Number.isSafeInteger(id) && id >= 0, `Invalid allocation id ${id}!`);
		assert(this.items[id] === undefined, `Allocation id ${id} is already occupied!`);

		const freeIndex = this.freeList.indexOf(id);
		if (freeIndex !== -1)
			this.freeList.splice(freeIndex, 1);

		for (let i = this.items.length; i < id; i++)
			this.freeList.push(i);

		const item = new type(id, ...args) as InstanceType<U>;
		this.items[id] = item;
		return item;
	}

	public get(id: number): T | undefined {
		return this.items[id];
	}

	public free(id: number): boolean {
		if (!Number.isSafeInteger(id) || id < 0 || this.items[id] === undefined)
			return false;
		this.items[id] = undefined;
		this.freeList.push(id);
		return true;
	}

	public *iter(): IterableIterator<T> {
		for (const item of this.items)
			if (item !== undefined)
				yield item;
	}

	public all(): T[] {
		return Array.from(this.iter());
	}

	public includes(item: T): boolean {
		return this.items.includes(item);
	}
}

type ObjectConstructor<T extends object, Args extends any[] = any[]> = (new (...args: Args) => T) | (abstract new (...args: Args) => T);