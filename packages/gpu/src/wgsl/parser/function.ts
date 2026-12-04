import type { WgslType } from "../types";
import type { SourceIter } from "./iter";
import { parseWgslType, type ParsedWgslType } from "./type";

export const parseWgslFunction = (iter: SourceIter): ParsedWgslFunctionDescription => {
	iter.expect("fn");
	const name = iter.parseIdent();
	iter.expect("(");
	const args: ParsedWgslArgumentDescription[] = [];
	if (!iter.nextIf(")")) do {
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
	let returnType: ParsedWgslType | null = null;
	const returnMeta: ParsedWgslMeta[] = [];
	if (iter.nextIf("->")) {
		while (iter.nextIf("@"))
			returnMeta.push(parseWgslMeta(iter));
		returnType = parseWgslType(iter);
	}
	return {
		name,
		args,
		returnMeta,
		returnType
	}
};

const parseWgslMeta = (iter: SourceIter): ParsedWgslMeta => {
	const name = iter.parseIdent();
	const args: string[] = [];
	if (iter.nextIf("(")) do {
		args.push(iter.collectWhile(c => c !== "," && c !== ")"));
	} while (iter.nextIf(","));
	iter.expect(")");

	return {
		name,
		args,
	};
};

export type ParsedWgslMeta = {
	readonly name: string;
	readonly args: string[];
};

export type ParsedWgslFunctionDescription = {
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