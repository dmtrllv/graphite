import { type WgslStruct, type WgslType, wgsl, type WgslStructSchema, type WgslMatrix, type WgslMatrixPrimitive, type WgslPrimitive, type WgslVec } from "../types";
import type { ParsedWgslMeta } from "./meta";
import type { ParsedWgslStructProps } from "./struct";
import { isParsedWgslType, type ParsedWgslType } from "./type";

export type ResolvedWgslTypes = Record<string, WgslType>;

export type ParsedWgslStruct = {
	meta: ParsedWgslMeta[];
	props: ParsedWgslStructProps;
};

export type ParsedWgslStructs = Record<string, ParsedWgslStruct>;

export const resolveType = (parsedTypes: ParsedWgslStructs, resolvedTypes: ResolvedWgslTypes, { name, generics }: ParsedWgslType): WgslType | null => {
	if (name in wgsl.primitives)
		return wgsl.primitives[name as keyof typeof wgsl.primitives]!;

	if (name in resolvedTypes)
		return resolvedTypes[name]!;

	if (name === "array") {
		const type = generics[0]!;
		if (!isParsedWgslType(type))
			return null;

		const length = generics[1]!;
		if (typeof length !== "number")
			return null;

		const dataType = resolveType(parsedTypes, resolvedTypes, type);
		if (!dataType)
			return null;

		return wgsl.array(dataType, length)
	}

	const matrix = parseMatrix(name, generics);
	if (matrix)
		return matrix;

	const vector = parseVector(name, generics);
	if (vector)
		return vector;

	if (name in parsedTypes)
		return resolveWgslStruct(parsedTypes, resolvedTypes, name, parsedTypes[name]!);

	return null;
};

export const resolveWgslStruct = (parsedTypes: ParsedWgslStructs, resolvedTypes: ResolvedWgslTypes, name: string, struct: ParsedWgslStruct): WgslStruct<string> => {
	const schema: WgslStructSchema = {};

	for (const p in struct.props) {
		const type = resolveType(parsedTypes, resolvedTypes, struct.props[p]!);
		if (!type) {
			console.log(`Could not resolve type for ${name}.${p}!`);
			continue;
		}
		schema[p] = type

	}
	resolvedTypes[name] = wgsl.struct(name, schema);
	return resolvedTypes[name];
};


const scalarSizes = [2, 3, 4];

const isScalarSize = (number: number): number is 2 | 3 | 4 => scalarSizes.includes(number);

const parseMatrix = (type: string, generics: (number | ParsedWgslType)[]): WgslMatrix<any> | null => {
	if (!type.startsWith("mat"))
		return null;
	const chars = type.substring(3).split("");
	const c = Number.parseInt(chars.shift() || "");
	if (!isScalarSize(c))
		return null;
	if (chars.shift() !== "x")
		return null;
	const r = Number.parseInt(chars.shift() || "");
	if (!isScalarSize(r))
		return null;
	const next = chars.shift();
	if (next === "f")
		return wgsl.mat(c, r, wgsl.f32);
	if (next === "h")
		return wgsl.mat(c, r, wgsl.f32);
	const t = generics[0];
	if (typeof t === "number")
		return null;
	if (t && (t.name in wgsl.primitives))
		return wgsl.mat(c, r, wgsl.primitives[t.name as keyof typeof wgsl.primitives] as WgslMatrixPrimitive);
	return null;
};

const parseVector = (type: string, generics: (number | ParsedWgslType)[]): WgslVec<WgslPrimitive> | null => {
	if (!type.startsWith("vec"))
		return null;
	const chars = type.substring(3).split("");
	const c = Number.parseInt(chars.shift() || "");
	if (!isScalarSize(c))
		return null;
	const n = chars.shift();
	switch (n) {
		case 'f': return wgsl.vec(c, wgsl.f32);
		case 'h': return wgsl.vec(c, wgsl.f16);
		case 'i': return wgsl.vec(c, wgsl.i32);
		case 'u': return wgsl.vec(c, wgsl.u32);
		default:
			const t = generics[0];
			if (typeof t === "number")
				return null;
			if (t && (t.name in wgsl.primitives))
				return wgsl.vec(c, wgsl.primitives[t.name as keyof typeof wgsl.primitives] as WgslMatrixPrimitive);
	}
	return null;
};
