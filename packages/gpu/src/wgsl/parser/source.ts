import { type WgslStruct, type WgslType } from "../types";
import { parseWgslBinding } from "./binding";
import { parseWgslFunction, type ParsedWgslFunctionDescription, type ParsedWgslMeta } from "./function";
import { SourceIter } from "./iter";
import { parseStruct } from "./struct";
import type { ParsedWgslType } from "./type";
import { resolveType, resolveWgslStruct, type ParsedWgslTypes } from "./type_resolver";

export const parseWgslSource = (source: string): GpuShaderDescription => {
	const iter = new SourceIter(source);

	const parsedBindings: ParsedGpuShaderBindingDescriptions = {};
	const parsedTypes: ParsedWgslTypes = {};

	const parsedVertexEntryPoints: Record<string, ParsedWgslFunctionDescription> = {};
	const parsedFragmentEntryPoints: Record<string, ParsedWgslFunctionDescription> = {};
	const parsedComputeEntryPoints: Record<string, ParsedWgslFunctionDescription> = {};

	while (!iter.ended) {
		if (iter.nextIf("struct")) {
			const name = iter.parseIdent();
			parsedTypes[name] = parseStruct(iter);
			continue;
		}

		let char: string | undefined = iter.next();

		switch (char) {
			case '/':
			case '@':
				if (iter.nextIf("bind(")) {
					const { name, type, binding } = parseWgslBinding(iter);

					parsedBindings[name] = {
						semantics: binding,
						type
					};
				} else if (iter.nextIf("vertex")) {
					const fn = parseWgslFunction(iter);
					if (fn.name in parsedVertexEntryPoints)
						console.warn(`Duplicate vertex function name!`);
					parsedVertexEntryPoints[fn.name] = fn;
				} else if (iter.nextIf("fragment")) {
					const fn = parseWgslFunction(iter);
					if (fn.name in parsedFragmentEntryPoints)
						console.warn(`Duplicate fragment function name!`);
					parsedFragmentEntryPoints[fn.name] = fn;
				} else if (iter.nextIf("compute")) {
					const fn = parseWgslFunction(iter);
					if (fn.name in parsedComputeEntryPoints)
						console.warn(`Duplicate compute function name!`);
					parsedComputeEntryPoints[fn.name] = fn;
				}
		}
	}

	const resolvedTypes: Record<string, WgslStruct<string>> = {};

	for (const name in parsedTypes)
		resolveWgslStruct(parsedTypes, resolvedTypes, name, parsedTypes[name]!);

	const bindings: GpuShaderBindingDescriptions = {}

	for (const b in parsedBindings) {
		const binding = parsedBindings[b]!;
		bindings[b] = {
			semantics: binding.semantics,
			type: resolveType(parsedTypes, resolvedTypes, binding.type) ?? binding.type.name,
		};
	}

	const vertexEntryPoints: GpuShaderEntryPoints = {};
	const fragmentEntryPoints: GpuShaderEntryPoints = {};
	const computeEntryPoints: GpuShaderEntryPoints = {};

	const resolveEntryPoint = (fn: ParsedWgslFunctionDescription): GpuShaderEntryDescription => {
		const args = fn.args.map(arg => ({ ...arg, type: resolveType(parsedTypes, resolvedTypes, arg.type) }) as GpuShaderEntryArgumentDescription);
		return {
			name: fn.name,
			args,
			returnMeta: fn.returnMeta,
			returnType: fn.returnType ? resolveType(parsedTypes, resolvedTypes, fn.returnType) : null
		};
	};

	const resolveEntryPoints = (from: Record<string, ParsedWgslFunctionDescription>, to: GpuShaderEntryPoints) => {
		for(const k in from)
			to[k] = resolveEntryPoint(from[k]!);
	};

	resolveEntryPoints(parsedVertexEntryPoints, vertexEntryPoints);
	resolveEntryPoints(parsedFragmentEntryPoints, fragmentEntryPoints);
	resolveEntryPoints(parsedComputeEntryPoints, computeEntryPoints);

	return {
		types: resolvedTypes,
		bindings,
		vertexEntryPoints,
		fragmentEntryPoints,
		computeEntryPoints,
	};
}

type ParsedGpuShaderBindingDescriptions = Record<string, ParsedGpuShaderBindingDescription>;

type ParsedGpuShaderBindingDescription = {
	readonly semantics: string;
	readonly type: ParsedWgslType;
};

export type GpuShaderBindingDescriptions = Record<string, GpuShaderBindingDescription>;

export type GpuShaderBindingDescription = {
	readonly semantics: string;
	readonly type: WgslType | string;
};

export type GpuShaderDescription = {
	readonly types: Record<string, WgslStruct<string>>;
	readonly bindings: GpuShaderBindingDescriptions;
	readonly vertexEntryPoints: GpuShaderEntryPoints;
	readonly fragmentEntryPoints: GpuShaderEntryPoints;
	readonly computeEntryPoints: GpuShaderEntryPoints;
};

export type GpuShaderEntryPoints = Record<string, GpuShaderEntryDescription>;

export type GpuShaderEntryDescription = {
	readonly name: string;
	readonly args: GpuShaderEntryArgumentDescription[];
	readonly returnType: WgslType | null;
	readonly returnMeta: ParsedWgslMeta[];
};

export type GpuShaderEntryArgumentDescription = {
	readonly name: string;
	readonly type: WgslType;
	readonly meta: ParsedWgslMeta[];
};