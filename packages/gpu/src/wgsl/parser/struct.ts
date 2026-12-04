import type { SourceIter } from "./iter";
import { parseWgslType, type ParsedWgslType } from "./type";

export type ParsedWgslStructProps = Record<string, ParsedWgslType>;

export const parseStruct = (iter: SourceIter) => {
	iter.expect("{");
	const props: ParsedWgslStructProps = {};
	while (!iter.ended && !iter.nextIf("}")) {
		const p = iter.parseIdent();
		iter.expect(":");
		const type = parseWgslType(iter);
		iter.nextIf(",");
		props[p] = type;
	}
	return props;
};
