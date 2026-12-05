import type { SourceIter } from "./iter";
import { parseWgslMeta, type ParsedWgslMeta } from "./meta";
import { parseWgslType, type ParsedWgslType } from "./type";

export const parseWgslFunction = (iter: SourceIter, fnMeta: ParsedWgslMeta[]): ParsedWgslFunctionDescription => {
	const name = iter.parseIdent();
	iter.expect("(");
	const args: ParsedWgslArgumentDescription[] = [];
	if (!iter.nextIf(")")) {
		do {
			const meta: ParsedWgslMeta[] = [];

			while (iter.nextIf("@"))
				meta.push(parseWgslMeta(iter));
			

			const name = iter.parseIdent();
			iter.expect(":");
			const type = parseWgslType(iter);
			args.push({
				name,
				meta,
				type
			})
		} while (iter.nextIf(","));
		iter.expect(")");
	}

	let returnType: ParsedWgslType | null = null;
	const returnMeta: ParsedWgslMeta[] = [];
	if (iter.nextIf("->")) {
		while (iter.nextIf("@"))
			returnMeta.push(parseWgslMeta(iter));
		returnType = parseWgslType(iter);
	}
	let scope = 1;
	iter.expect("{");
	while (!iter.ended && scope > 0) {
		if (iter.nextIf("}"))
			scope--;
		else if (iter.nextIf("{"))
			scope++;
		else
			iter.next();
	}

	return {
		meta: fnMeta,
		name,
		args,
		returnMeta,
		returnType
	}
};

export type ParsedWgslFunctionDescription = {
	readonly meta: ParsedWgslMeta[];
	readonly name: string;
	readonly args: ParsedWgslArgumentDescription[];
	readonly returnMeta: ParsedWgslMeta[];
	readonly returnType: ParsedWgslType | null;
};

export type ParsedWgslArgumentDescription = {
	readonly meta: ParsedWgslMeta[];
	readonly name: string;
	readonly type: ParsedWgslType;
};