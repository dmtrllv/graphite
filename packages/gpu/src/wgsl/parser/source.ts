import { type WgslStruct, type WgslType } from "../types";
import { parseWgslVar } from "./binding";
import { parseWgslFunction, type ParsedWgslFunctionDescription } from "./function";
import { SourceIter } from "./iter";
import { parseWgslMeta, type ParsedWgslMeta } from "./meta";
import { parseStruct } from "./struct";
import type { ParsedWgslType } from "./type";
import { resolveType, resolveWgslStruct, type ParsedWgslStructs } from "./type_resolver";

export const parseWgslSource = (source: string): ParsedGpuShaderDescription => {
	const iter = new SourceIter(source);

	const parsedBindings: ParsedGpuShaderBindingDescriptions = {};
	const parsedTypes: ParsedWgslStructs = {};

	const parsedFunctions: Record<string, ParsedWgslFunctionDescription> = {};

	while (!iter.ended) {
		const meta: ParsedWgslMeta[] = [];
		while (iter.nextIf("@"))
			meta.push(parseWgslMeta(iter));

		if (iter.nextIf("struct")) {
			const name = iter.parseIdent();
			parsedTypes[name] = {
				meta,
				props: parseStruct(iter)
			};
			continue;
		} else if (iter.nextIf("fn")) {
			const fn = parseWgslFunction(iter, meta);
			parsedFunctions[fn.name] = fn;
		} else if (iter.nextIf("var")) {
			const { name, type } = parseWgslVar(iter);
			const binding = meta.find(m => m.name === "binding");
			const semantics = binding?.args[0];
			if (typeof semantics === "string") {
				parsedBindings[name] = {
					semantics,
					type,
					meta
				};
			}
		} else {
			iter.next();
		}
	}

	const resolvedTypes: Record<string, WgslStruct<string>> = {};

	for (const name in parsedTypes) {
		const type = parsedTypes[name]!;
		resolveWgslStruct(parsedTypes, resolvedTypes, name, type);
	}

	const bindings: GpuShaderBindingDescriptions = {}

	for (const b in parsedBindings) {
		const binding = parsedBindings[b]!;
		bindings[b] = {
			semantics: binding.semantics,
			type: resolveType(parsedTypes, resolvedTypes, binding.type) ?? binding.type.name,
		};
	}

	const resolveFunction = (fn: ParsedWgslFunctionDescription): GpuShaderFunction => {
		const args = fn.args.map(arg => ({ ...arg, type: resolveType(parsedTypes, resolvedTypes, arg.type) }) as GpuShaderEntryArgumentDescription);
		return {
			meta: fn.meta,
			name: fn.name,
			args,
			returnMeta: fn.returnMeta,
			returnType: fn.returnType ? resolveType(parsedTypes, resolvedTypes, fn.returnType) : null
		};
	};
	const functions: GpuShaderFunctions = {};

	for (const k in parsedFunctions)
		functions[k] = resolveFunction(parsedFunctions[k]!);

	return {
		types: resolvedTypes,
		bindings,
		functions
	};
}

type ParsedGpuShaderBindingDescriptions = Record<string, ParsedGpuShaderBindingDescription>;

type ParsedGpuShaderBindingDescription = {
	readonly meta: ParsedWgslMeta[];
	readonly semantics: string;
	readonly type: ParsedWgslType;
};

export type GpuShaderBindingDescriptions = Record<string, GpuShaderBindingDescription>;

export type GpuShaderBindingDescription = {
	readonly semantics: string;
	readonly type: WgslType | string;
};

export type ParsedGpuShaderDescription = {
	readonly types: Record<string, WgslStruct<string>>;
	readonly bindings: GpuShaderBindingDescriptions;
	readonly functions: GpuShaderFunctions;
};

export type GpuShaderFunctions = Record<string, GpuShaderFunction>;

export type GpuShaderFunction = {
	readonly meta: ParsedWgslMeta[];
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