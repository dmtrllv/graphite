import type { SourceIter } from "./iter";
import type { ParsedWgslType } from "./type";

export const parseWgslFunction = (iter: SourceIter) => {
	
};

export type ParsedWgslFunctionDescription = {
	readonly name: string;
	readonly arguments: ParsedWgslArgumentDescription[];
	readonly return: ParsedWgslType;
};

export type ParsedWgslArgumentDescription = {
	readonly name: string;
	readonly type: ParsedWgslType;
};