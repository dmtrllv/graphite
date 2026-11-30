import type { Arch } from "./arch";
import type { Component } from "./component";
import type { BufferType, JSType } from "./type";

export class Entity {
	private readonly arch: Arch;
	public readonly id: number;

	public constructor(id: number, arch: Arch) {
		this.id = id;
		this.arch = arch;
	}

	public addComponent<T extends BufferType>(type: Component<T>, data: JSType<T>) {
		this.arch.addComponent(this, type, data);
		return this;
	}

	public destroy() {
		this.arch.free(this.id);
	}
}