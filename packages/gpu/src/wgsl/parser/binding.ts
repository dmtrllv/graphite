import type { SourceIter } from "./iter";
import { parseWgslType, type ParsedWgslType } from "./type";

export const parseWgslVar = (iter: SourceIter): ParsedWgslVar => {
	let storage: string | null = null;
	if (iter.nextIf("<")) {
		storage = iter.collectWhile(c => c !== ">");
		iter.next();
	}
	const name = iter.collectWhile(c => c !== ":");
	iter.next();
	const type = parseWgslType(iter);
	return { name, type };
};

export type ParsedWgslVar = {
	readonly name: string;
	readonly type: ParsedWgslType;
};