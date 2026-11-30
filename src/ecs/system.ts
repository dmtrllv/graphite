export type ComponentMap = Record<string, Component<any>>;

declare const TAG: unique symbol;

export class Query<T extends ComponentMap> {
	public static readonly create = <const T extends ComponentMap>(components: T): Query<T> => new Query(components);

	declare public readonly [TAG]: Query<T>;

	private constructor(map: T) {

	}
}

export const query = Query.create;

export class Res<T extends any> {
	public readonly type: ResourceType<T>;

	public constructor(type: ResourceType<T>) {
		this.type = type;
	}
}

export type ResourceType<T> = new () => T;

const TYPE = Symbol("TYPE");

type Type<T extends string> = {
	readonly [TYPE]: T;
	readonly bytes: number;
};

type PrimitiveJsType = NumberConstructor | BooleanConstructor | StringConstructor;

export type PrimitiveType<T extends string, U extends PrimitiveJsType> = Type<"primitive"> & {
	readonly type: T;
	readonly constructor: U;
};

export type ArrayType<T extends BufferType, Length extends number> = Type<"array"> & {
	readonly item: T;
	readonly length: Length;
};

type StructProps = {
	[key: string]: BufferType | StructProps;
};

type WithOffset<T extends StructProps> = {
	[K in keyof T]: { readonly offset: number } & (
		T[K] extends BufferType ? T[K] :
		T[K] extends StructProps ? StructType<T[K]> :
		never
	);
};

export type StructType<T extends StructProps> = Type<"struct"> & {
	readonly properties: WithOffset<T>;
};

type BufferType = Type<string> | ArrayType<any, number> | StructType<any>;

type ParseBufferType<T extends BufferType | StructProps> =
	T extends StructType<infer P> ? { readonly [K in keyof P]: ParseBufferType<P[K]> } :
	T extends ArrayType<infer U, infer L> ? ReadonlyArray<ParseBufferType<U>> & { readonly length: L } :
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

const parseWithOffset = <T extends StructProps>(properties: T, offset: number = 0): [number, WithOffset<T>] => {
	const withOffset = {} as any;

	for (const k in properties) {
		let prop: any = properties[k]!;

		const key = k as keyof WithOffset<T>;

		if (!isType(prop))
			prop = struct(prop);

		if (isStructType(prop)) {
			const [_, properties] = parseWithOffset(prop.properties, offset);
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
	return [offset, withOffset];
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

export class Component<T extends BufferType> {
	public static create<T extends BufferType>(type: T): Component<T>;
	public static create<T extends StructProps>(type: T): Component<StructType<T>>;
	public static create(type: BufferType | StructProps) {
		if (!isStructType(type))
			type = struct(type as StructProps);
		return new Component(type);
	}

	public readonly type: T;

	private constructor(type: T) {
		this.type = type;
	}
}

type CreateSystemArgs<T extends readonly SystemArg[]> = [...T, system: SystemRunner<T>]

export class System<T extends readonly SystemArg[]> {
	public static readonly create = <T extends readonly SystemArg[]>(...args: CreateSystemArgs<T>) => new System(...args);

	private readonly args: T;
	private readonly system: SystemRunner<T>;

	private constructor(...args: CreateSystemArgs<T>) {
		this.system = args.pop() as SystemRunner<T>;
		this.args = args as any;
	}

	public run() {

	}
}

type ResolvedComponent<T> = T extends Component<infer U> ? ParseBufferType<U> : never;

type EntityIter<T extends ComponentMap> = Iterable<{
	readonly [K in keyof T]: ResolvedComponent<T[K]>
}>;

export type ResolvedArgs<T extends readonly SystemArg[]> = {
	[K in keyof T]:
	T[K] extends Query<infer U> ? EntityIter<U> :
	T[K] extends Res<infer U> ? U : never;
};

export type SystemRunner<T extends readonly SystemArg[]> = (...args: ResolvedArgs<T>) => void;

type SystemArg = Query<any> | Res<any>;

const Vec2 = struct({
	x: f32,
	y: f32,
});

const transform = Component.create({
	position: Vec2,
	scale: Vec2,
	rotation: f32,
});

const system = System.create(query({ transform }), (entities) => {
	for (const entity of entities) {
		entity.transform.position.x
	}
});

console.log(JSON.stringify(transform, null, 4));