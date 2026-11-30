
import { isArrayType, isStructType, type BufferType, type PrimitiveType, type StructProps, type StructType, struct } from "./type";

export type ComponentBufferView = {
	create: (view: DataView) => object;
	write: (view: DataView, value: any) => void;
} | {
	read: (view: DataView) => any;
	write: (view: DataView, value: any) => void;
};

type BufferOffset = {
	value: number;
};

export const defineView = (target: object, key: PropertyKey, bufferView: ComponentBufferView, view: DataView) => {
	if ("create" in bufferView) {
		Object.defineProperty(target, key, {
			enumerable: true,
			configurable: true,
			value: bufferView.create(view)
		});
	} else {
		Object.defineProperty(target, key, {
			enumerable: true,
			configurable: true,
			get: () => bufferView.read(view),
			set: value => bufferView.write(view, value)
		});
	}
};

const createPrimitiveView = (type: PrimitiveType, offset: number, baseOffset: BufferOffset): ComponentBufferView => {
	switch (type.type) {
		case "f32":
			return {
				read: view => view.getFloat32(baseOffset.value + offset, true),
				write: (view, value) => view.setFloat32(baseOffset.value + offset, value, true)
			};

		case "i8":
			return {
				read: view => view.getInt8(baseOffset.value + offset),
				write: (view, value) => view.setInt8(baseOffset.value + offset, value)
			};

		case "i16":
			return {
				read: view => view.getInt16(baseOffset.value + offset, true),
				write: (view, value) => view.setInt16(baseOffset.value + offset, value, true)
			};

		case "i32":
			return {
				read: view => view.getInt32(baseOffset.value + offset, true),
				write: (view, value) => view.setInt32(baseOffset.value + offset, value, true)
			};

		case "i64":
			return {
				read: view => view.getBigInt64(baseOffset.value + offset, true),
				write: (view, value) => view.setBigInt64(baseOffset.value + offset, BigInt(value), true)
			};

		case "u8":
			return {
				read: view => view.getUint8(baseOffset.value + offset),
				write: (view, value) => view.setUint8(baseOffset.value + offset, value)
			};

		case "u16":
			return {
				read: view => view.getUint16(baseOffset.value + offset, true),
				write: (view, value) => view.setUint16(baseOffset.value + offset, value, true)
			};

		case "u32":
			return {
				read: view => view.getUint32(baseOffset.value + offset, true),
				write: (view, value) => view.setUint32(baseOffset.value + offset, value, true)
			};

		case "u64":
			return {
				read: view => view.getBigUint64(baseOffset.value + offset, true),
				write: (view, value) => view.setBigUint64(baseOffset.value + offset, BigInt(value), true)
			};

		case "bool":
			return {
				read: view => view.getUint8(baseOffset.value + offset) !== 0,
				write: (view, value) => view.setUint8(baseOffset.value + offset, value ? 1 : 0)
			};

		case "char":
			return {
				read: view => String.fromCharCode(view.getUint8(baseOffset.value + offset)),
				write: (view, value) => view.setUint8(baseOffset.value + offset, value.charCodeAt(0))
			};

		default:
			throw new Error(`Unsupported primitive type: ${type.type}`);
	}
};

const compileBufferView = (type: BufferType, offset: number, baseOffset: BufferOffset): ComponentBufferView => {
	if (isStructType(type)) {
		const properties = Object.entries(type.properties).map(([key, property]: any) => ({
			key,
			view: compileBufferView(property, offset + property.offset, baseOffset)
		}));

		return {
			create: view => {
				const result: Record<string, any> = {};

				for (const property of properties)
					defineView(result, property.key, property.view, view);

				return result;
			},
			write: (view, value) => {
				for (const property of properties)
					property.view.write(view, value[property.key]);
			}
		};
	}

	if (isArrayType(type)) {
		const items = Array.from({ length: type.length }, (_, i) =>
			compileBufferView(type.item, offset + i * type.item.bytes, baseOffset)
		);

		return {
			create: view => {
				const result = new Array(type.length);

				for (let i = 0; i < items.length; i++)
					defineView(result, i, items[i]!, view);

				return result;
			},
			write: (view, value) => {
				for (let i = 0; i < items.length; i++)
					items[i]!.write(view, value[i]);
			}
		};
	}

	return createPrimitiveView(type as any, offset, baseOffset);
};

export class Component<T extends BufferType = BufferType> {
	private static counter = 0;

	public static getBitmask(components: Component[]) {
		return components.reduce((bitmask, component) => component.bitmask | bitmask, 0)
	}

	public static create<T extends BufferType>(type: T): Component<T>;
	public static create<T extends StructProps>(type: T): Component<StructType<T>>;
	public static create(type: BufferType | StructProps) {
		if (!isStructType(type) && !isArrayType(type) && !("bytes" in type))
			type = struct(type as StructProps);

		return new Component(type as BufferType, 1 << this.counter++);
	}

	public readonly type: T;
	public readonly bitmask: number;

	private constructor(type: T, bitmask: number) {
		this.type = type;
		this.bitmask = bitmask;
	}

	public createBufferView(offset: number, baseOffset: BufferOffset = { value: 0 }): ComponentBufferView {
		return compileBufferView(this.type, offset, baseOffset);
	}
}
