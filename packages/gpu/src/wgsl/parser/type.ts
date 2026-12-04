import type { SourceIter } from "./iter";

export type ParsedWgslType = {
	readonly name: string;
	readonly generics: (ParsedWgslType | number)[];
};

export const parseWgslType = (iter: SourceIter): ParsedWgslType => {
	const name = iter.parseIdent();
	const generics: (ParsedWgslType | number)[] = [];

	if (iter.nextIf("<")) {
		do {
			const c = iter.peek();
			if (c && c >= "0" && c <= "9")
				generics.push(Number(iter.collectWhile(c => c >= "0" && c <= "9")));
			else
				generics.push(parseWgslType(iter));
		} while (iter.nextIf(","));
		iter.expect(">");
	}

	return { name, generics };
};

export const isParsedWgslType = (type: number | ParsedWgslType): type is ParsedWgslType => typeof type !== "number";
