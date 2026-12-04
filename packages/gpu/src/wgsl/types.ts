export type TypeDecl<Type extends string> = {
	readonly type: Type;
	readonly bytes: number;
};

type InferWgslTypeName<T> = T extends TypeDecl<infer N> ? N : never;

export type WgslType =
	| WgslPrimitive
	| WgslArray<TypeDecl<string>>
	| WgslStruct<string>
	| WgslVec<WgslPrimitive>
	| WgslMatrix<WgslMatrixPrimitive>;

export type WgslPrimitiveTypeMap = typeof primitives;

export type WgslPrimitive = WgslPrimitiveTypeMap[keyof WgslPrimitiveTypeMap];

export type WgslVec<T extends WgslPrimitive, Count extends 2 | 3 | 4 = 2 | 3 | 4> = TypeDecl<`vec${Count}<${InferWgslTypeName<T>}>`> & { readonly items: Count; };

export type WgslVec2<T extends WgslPrimitive> = WgslVec<T, 2>;
export type WgslVec3<T extends WgslPrimitive> = WgslVec<T, 3>;
export type WgslVec4<T extends WgslPrimitive> = WgslVec<T, 4>;

export type WgslMatrixPrimitive = WgslPrimitiveTypeMap["f16"] | WgslPrimitiveTypeMap["f32"];

export type WgslMatrix<T extends WgslMatrixPrimitive, C extends 2 | 3 | 4 = 2 | 3 | 4, R extends 2 | 3 | 4 = 2 | 3 | 4> = TypeDecl<`mat${C}x${R}<${InferWgslTypeName<T>}>`>;

export type WgslArray<T extends TypeDecl<string>, Length extends number = number> = TypeDecl<`array<${InferWgslTypeName<T>}>`> & {
	readonly length: Length;
	readonly dataType: T;
}

export type WgslStruct<Name extends string, T extends WgslStructSchema = WgslStructSchema> = TypeDecl<`struct-${Name}`> & {
	readonly properties: WgslStructProperties<T>;
}

export type WgslStructSchema = Record<string, TypeDecl<string>>;

export type WgslStructProperty<T extends TypeDecl<string>> = T & { readonly offset: number };
export type WgslStructProperties<T extends WgslStructSchema> = {
	readonly [K in keyof T]: WgslStructProperty<T[K]>;
};

type DefaultScalar = WgslPrimitiveTypeMap["f32"];

const createType = <const Type extends string, Props extends {}>(type: Type, bytes: number, props?: Props): Props & TypeDecl<Type> => {
	return Object.assign(props || {}, { type, bytes }) as Props & TypeDecl<Type>;
};

function vec<Count extends 2 | 3 | 4>(count: Count): WgslVec<DefaultScalar, Count>;
function vec<Count extends 2 | 3 | 4, T extends WgslPrimitive>(count: Count, { type, bytes }: T): WgslVec<T, Count>;
function vec<Count extends 2 | 3 | 4>(count: Count, { type, bytes }: WgslPrimitive = primitives.f32): WgslVec<WgslPrimitive, Count> {
	return createType(`vec${count}<${type}>`, bytes * count, { items: count }) as WgslVec<WgslPrimitive, Count>;
}

function vec2(): WgslVec2<DefaultScalar>;
function vec2<T extends WgslPrimitive>({ type, bytes }: T): WgslVec2<T>;
function vec2({ type, bytes }: WgslPrimitive = primitives.f32): WgslVec2<WgslPrimitive> {
	return createType(`vec2<${type}>`, bytes * 2, { items: 2 });
}

function vec3(): WgslVec3<DefaultScalar>;
function vec3<T extends WgslPrimitive>({ type, bytes }: T): WgslVec3<T>;
function vec3({ type, bytes }: WgslPrimitive = primitives.f32): WgslVec3<WgslPrimitive> {
	return createType(`vec3<${type}>`, bytes * 3, { items: 3 });
}

function vec4(): WgslVec4<DefaultScalar>;
function vec4<T extends WgslPrimitive>({ type, bytes }: T): WgslVec4<T>;
function vec4({ type, bytes }: WgslPrimitive = primitives.f32): WgslVec4<WgslPrimitive> {
	return createType(`vec4<${type}>`, bytes * 4, { items: 4 });
}

function mat<C extends 2 | 3 | 4, R extends 2 | 3 | 4>(columns: C, rows: R): WgslMatrix<DefaultScalar, C, R>;
function mat<T extends WgslMatrixPrimitive, C extends 2 | 3 | 4, R extends 2 | 3 | 4>(columns: C, rows: R, { type, bytes }: T): WgslMatrix<T, C, R>;
function mat<C extends 2 | 3 | 4, R extends 2 | 3 | 4>(columns: C, rows: R, { type, bytes }: WgslMatrixPrimitive = primitives.f32): WgslMatrix<WgslMatrixPrimitive, C, R> {
	return createType(`mat${columns}x${rows}<${type}>`, bytes * columns * rows);
}

const array = <T extends TypeDecl<N>, Length extends number = number, N extends string = string>(type: T, length: Length): WgslArray<T, Length> => {
	return createType(`array<${type.type}>`, type.bytes * length, { length, dataType: type }) as WgslArray<T, Length>;
};

// todo add alignment
function struct<Name extends string, T extends WgslStructSchema>(name: Name, props: T): WgslStruct<Name, T>;
function struct<T extends WgslStructSchema>(props: T): WgslStruct<"anonymous", T>;
function struct<Name extends string, T extends WgslStructSchema>(propsOrName: T | Name, maybeProps?: T): WgslStruct<Name, T> {
	const props = maybeProps || propsOrName as T;
	const name = typeof propsOrName === "string" ? propsOrName : "anonymous";
	let bytes = 0;
	const properties: Record<string, any> = {};
	for (const k in props) {
		const type = props[k]!;

		properties[k] = {
			...props[k],
			offset: bytes
		};

		bytes += type.bytes;
	}
	return createType(`struct-${name}`, bytes, { properties }) as WgslStruct<Name, T>
}

const isPrimitive = (type: TypeDecl<string>): type is WgslPrimitive => Object.values(primitives).includes(type as WgslPrimitive);
const isVec2 = (type: TypeDecl<string>): type is WgslVec2<WgslPrimitive> => type.type.startsWith("vec2<");
const isVec3 = (type: TypeDecl<string>): type is WgslVec3<WgslPrimitive> => type.type.startsWith("vec3<");
const isVec4 = (type: TypeDecl<string>): type is WgslVec4<WgslPrimitive> => type.type.startsWith("vec4<");
const isVec = (type: TypeDecl<string>): type is WgslVec4<WgslPrimitive> => type.type.startsWith("vec");
const isMat = (type: TypeDecl<string>): type is WgslMatrix<WgslMatrixPrimitive, 2 | 3 | 4, 2 | 3 | 4> => type.type.startsWith("mat");
const isStruct = (type: TypeDecl<string>): type is WgslPrimitive => type.type === "struct";
const isArray = (type: TypeDecl<string>): type is WgslPrimitive => type.type.startsWith("array<");

const primitives = {
	bool: createType("bool", 8),
	f16: createType("f16", 2),
	f32: createType("f32", 4),
	i32: createType("i32", 4),
	u32: createType("u32", 4),
} as const;

export const wgsl = {
	...primitives,
	primitives,
	vec,
	vec2,
	vec3,
	vec4,
	mat,
	array,
	struct,
	isPrimitive,
	isVec2,
	isVec3,
	isVec4,
	isVec,
	isMat,
	isArray,
	isStruct
} as const;