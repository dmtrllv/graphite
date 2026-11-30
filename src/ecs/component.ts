import { isStructType, struct, type BufferType, type StructProps, type StructType } from "./type";

export class Component<T extends BufferType> {
	private static counter = 0;
	
	public static getBitmask(components: Component<any>[]) {
		return components.reduce((bitmask, component) => component.bitmask | bitmask, 0)
	}
	
	public static create<T extends BufferType>(type: T): Component<T>;
	public static create<T extends StructProps>(type: T): Component<StructType<T>>;
	public static create(type: BufferType | StructProps) {
		if (!isStructType(type))
			type = struct(type as StructProps);
		return new Component(type, 1 << this.counter++);
	}

	public readonly type: T;
	public readonly bitmask: number;

	private constructor(type: T, bitmask: number) {
		this.type = type;
		this.bitmask = bitmask;
	}
}

