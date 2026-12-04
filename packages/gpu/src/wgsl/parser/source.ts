import { wgsl, type WgslStruct, type WgslStructSchema, type WgslType } from "../types";
import { parseWgslBinding } from "./binding";
import { SourceIter } from "./iter";
import { parseStruct, type ParsedWgslStructProps } from "./struct";
import type { ParsedWgslType } from "./type";
import { resolveType, resolveWgslStruct, type ParsedWgslTypes } from "./type_resolver";

export const parseWgslSource = (source: string): GpuShaderDescription => {
	const iter = new SourceIter(source);

	const parsedBindings: ParsedGpuShaderBindingDescriptions = {};
	const parsedTypes: ParsedWgslTypes = {};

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

				} else if (iter.nextIf("fragment")) {

				} else if (iter.nextIf("compute")) {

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

	return {
		types: resolvedTypes,
		bindings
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
	readonly vertex?: GpuShaderEntryDescription;
	readonly fragment?: GpuShaderEntryDescription;
	readonly compute?: GpuShaderEntryDescription;
}

export type GpuShaderEntryDescription = {
	readonly name: string;
	readonly arguments: GpuShaderEntryArgumentDescription[];
	readonly return: WgslType;
};

export type GpuShaderEntryArgumentDescription = {
	readonly name: string;
	readonly type: WgslType;
};