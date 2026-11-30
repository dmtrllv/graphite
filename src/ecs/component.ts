
import { isArrayType, isStructType, type BufferType, type PrimitiveType, type StructProps, type StructType, struct } from "./type";

export type ComponentBufferView =
	| {
		create: (view: DataView) => object;
	}
	| {
		read: (view: DataView) => any;
		write: (view: DataView, value: any) => void;
	};

const defineView = (target: object, key: PropertyKey, bufferView: ComponentBufferView, view: DataView) => {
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

const createPrimitiveView = (type: PrimitiveType, offset: number): ComponentBufferView => {
	switch (type.type) {
		case "f32":
			return {
				read: view => view.getFloat32(offset, true),
				write: (view, value) => view.setFloat32(offset, value, true)
			};

		case "i8":
			return {
				read: view => view.getInt8(offset),
				write: (view, value) => view.setInt8(offset, value)
			};

		case "i16":
			return {
				read: view => view.getInt16(offset, true),
				write: (view, value) => view.setInt16(offset, value, true)
			};

		case "i32":
			return {
				read: view => view.getInt32(offset, true),
				write: (view, value) => view.setInt32(offset, value, true)
			};

		case "i64":
			return {
				read: view => view.getBigInt64(offset, true),
				write: (view, value) => view.setBigInt64(offset, BigInt(value), true)
			};

		case "u8":
			return {
				read: view => view.getUint8(offset),
				write: (view, value) => view.setUint8(offset, value)
			};

		case "u16":
			return {
				read: view => view.getUint16(offset, true),
				write: (view, value) => view.setUint16(offset, value, true)
			};

		case "u32":
			return {
				read: view => view.getUint32(offset, true),
				write: (view, value) => view.setUint32(offset, value, true)
			};

		case "u64":
			return {
				read: view => view.getBigUint64(offset, true),
				write: (view, value) => view.setBigUint64(offset, BigInt(value), true)
			};

		case "bool":
			return {
				read: view => view.getUint8(offset) !== 0,
				write: (view, value) => view.setUint8(offset, value ? 1 : 0)
			};

		case "char":
			return {
				read: view => String.fromCharCode(view.getUint8(offset)),
				write: (view, value) => view.setUint8(offset, value.charCodeAt(0))
			};

		default:
			throw new Error(`Unsupported primitive type: ${type.type}`);
	}
};

const compileBufferView = (type: BufferType, offset: number): ComponentBufferView => {
	if (isStructType(type)) {
		const properties = Object.entries(type.properties).map(([key, property]: any) => ({
			key,
			view: compileBufferView(property, offset + property.offset)
		}));

		return {
			create: view => {
				const result: Record<string, any> = {};

				for (const property of properties)
					defineView(result, property.key, property.view, view);

				return result;
			}
		};
	}

	if (isArrayType(type)) {
		const items = Array.from({ length: type.length }, (_, i) =>
			compileBufferView(type.item, offset + i * type.item.bytes)
		);

		return {
			create: view => {
				const result = new Array(type.length);

				for (let i = 0; i < items.length; i++)
					defineView(result, i, items[i]!, view);

				return result;
			}
		};
	}

	return createPrimitiveView(type as any, offset);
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

	public createBufferView(offset: number): ComponentBufferView {
		return compileBufferView(this.type, offset);
	}
}
