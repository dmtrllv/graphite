const TYPE = Symbol("TYPE");

export type Type<T extends string> = {
	readonly [TYPE]: T;
	readonly bytes: number;
};

type PrimitiveJsType = NumberConstructor | BooleanConstructor | StringConstructor;

export type PrimitiveType<T extends string = string, U extends PrimitiveJsType = PrimitiveJsType> = Type<"primitive"> & {
	readonly type: T;
	readonly constructor: U;
};

export type ArrayType<T extends BufferType = BufferType, Length extends number = number> = Type<"array"> & {
	readonly item: T;
	readonly length: Length;
};

export type StructProps = {
	[key: string]: BufferType | StructProps;
};

type WithOffset<T extends StructProps = Record<string, BufferType>> = {
	[K in keyof T]: { readonly offset: number } & (
		T[K] extends BufferType ? T[K] :
		T[K] extends StructProps ? StructType<T[K]> :
		never
	);
};

export type StructType<T extends StructProps> = Type<"struct"> & {
	readonly properties: WithOffset<T>;
};

export type BufferType = Type<string> | ArrayType<any, number> | StructType<any>;

export type ReadonlyJSType<T extends BufferType | StructProps> =
	T extends StructType<infer P> ? { readonly [K in keyof P]: ReadonlyJSType<P[K]> } :
	T extends ArrayType<infer U, infer L> ? ReadonlyArray<ReadonlyJSType<U>> & { readonly length: L } :
	T extends PrimitiveType<string, NumberConstructor> ? number :
	T extends PrimitiveType<string, BooleanConstructor> ? boolean :
	T extends PrimitiveType<string, StringConstructor> ? string :
	never;


export type JSType<T extends BufferType | StructProps> =
	T extends StructType<infer P> ? { [K in keyof P]: JSType<P[K]> } :
	T extends ArrayType<infer U, infer L> ? Array<JSType<U>> & { readonly length: L } :
	T extends PrimitiveType<string, NumberConstructor> ? number :
	T extends PrimitiveType<string, BooleanConstructor> ? boolean :
	T extends PrimitiveType<string, StringConstructor> ? string :
	never;

const primitive = <T extends string, U extends PrimitiveJsType>(type: T, bytes: number, constructor: U): PrimitiveType<T, U> => ({
	[TYPE]: "primitive",
	type,
	bytes,
	constructor
});

export const array = <T extends BufferType, Length extends number>(item: T, length: Length): ArrayType<T, Length> => ({
	[TYPE]: "array",
	bytes: item.bytes * length,
	item,
	length
});

export const isStructType = <T extends StructProps>(obj: object): obj is StructType<T> => TYPE in obj && obj[TYPE] === "struct";

export const isType = (obj: object): obj is BufferType => TYPE in obj;

export const isArrayType = (obj: object): obj is ArrayType => TYPE in obj && "item" in obj && "length" in obj;

const parseWithOffset = <T extends StructProps>(properties: T, offset: number = 0): [number, WithOffset<T>] => {
	const withOffset = {} as WithOffset;

	for (const k in properties) {
		let prop: BufferType | StructProps = properties[k]!;

		const key = k as keyof typeof withOffset;

		if (!isType(prop))
			prop = struct(prop);

		if (isStructType(prop)) {
			const [_, properties] = parseWithOffset(prop.properties);
			withOffset[key] = {
				...prop,
				properties,
				offset
			};
		} else {
			withOffset[key] = {
				...prop,
				offset
			};
		}

		offset += prop.bytes;
	}
	return [offset, withOffset as WithOffset<T>];
}

export const struct = <T extends StructProps>(properties: T): StructType<T> => {
	const [bytes, withOffset] = parseWithOffset<T>(properties);

	return {
		[TYPE]: "struct",
		bytes,
		properties: withOffset
	};
};

export const f32 = primitive("f32", 4, Number);
export const i8 = primitive("i8", 1, Number);
export const i16 = primitive("i16", 2, Number);
export const i32 = primitive("i32", 4, Number);
export const i64 = primitive("i64", 8, Number);
export const u8 = primitive("u8", 1, Number);
export const u16 = primitive("u16", 2, Number);
export const u32 = primitive("u32", 4, Number);
export const u64 = primitive("u64", 8, Number);
export const bool = primitive("bool", 8, Boolean);
export const char = primitive("char", 8, String);
