import type { SourceIter } from "./iter";

export const parseWgslMeta = (iter: SourceIter): ParsedWgslMeta => {
	const name = iter.parseIdent();
	const args: string[] = [];

	if (iter.nextIf("(")) {
		while (!iter.nextIf(")")) {
			args.push(iter.collectWhile(c => c !== "," && c !== ")").trim());
			if (!iter.nextIf(","))
				iter.expect(")");
			else
				continue;
			break;
		}
	}

	return { name, args };
};

export type ParsedWgslMeta = {
	readonly name: string;
	readonly args: string[];
};
